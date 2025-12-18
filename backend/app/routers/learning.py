from fastapi import APIRouter, Depends, Query, HTTPException
from typing import List, Optional
from pydantic import BaseModel
from ..database import get_db

router = APIRouter(prefix="/api/learning", tags=["learning"])


class LearningPathRequest(BaseModel):
    current_skills: List[str]
    target_skill: str


class LearningStep(BaseModel):
    skill: str
    level: str
    estimated_hours: int
    resources: List[dict]
    mentors: List[dict]
    type: Optional[str] = None


@router.post("/path")
async def generate_learning_path(
    request: LearningPathRequest,
    db=Depends(get_db),
):
    """Generate a learning path using Neo4j when available.

    The endpoint first tries to build a path from the knowledge graph
    (skills, documents, mentors). If anything goes wrong or no graph
    data is found, it falls back to a simple heuristic path so the
    endpoint remains stable.
    """

    steps: List[LearningStep] = []
    difficulty: Optional[str] = None
    suggested_prerequisites: List[str] = []

    # --- Primary strategy: use Neo4j graph data ---
    try:
        query = """
        MATCH (target:Skill {name: $target_skill})

        // Prerequisite or related skills the user does not already have
        OPTIONAL MATCH (prereq:Skill)-[:PREREQUISITE_OF]->(target)
        WHERE NOT prereq.name IN $current_skills
        WITH target, collect(DISTINCT prereq.name) AS prereq_names

        OPTIONAL MATCH (target)<-[:RELATED_TO]-(related:Skill)
        WHERE NOT related.name IN $current_skills
        WITH target, prereq_names + collect(DISTINCT related.name) AS all_prereqs

        // Learning resources for the target skill
        OPTIONAL MATCH (d:Document)-[:COVERS_TOPIC]->(target)
        WITH target, all_prereqs,
             collect(DISTINCT {id: d.id, title: d.title, type: d.type, rating: d.rating})[..5] AS resources

        // Mentors with high expertise in the target skill
        OPTIONAL MATCH (p:Person)-[:HAS_SKILL]->(target)
        WHERE p.expertise_level >= 4
        WITH target, all_prereqs, resources,
             collect(DISTINCT {id: p.id, name: p.name, level: p.expertise_level, department: p.department})[..3] AS mentors

        RETURN target.name AS target_skill,
               coalesce(target.level, 'Advanced') AS difficulty,
               all_prereqs[..3] AS suggested_prerequisites,
               resources,
               mentors
        """

        result = db.run(
            query,
            {
                "target_skill": request.target_skill,
                "current_skills": request.current_skills,
            },
        )
        record = result.single()

        if record:
            data = dict(record)

            # Build steps from graph data
            for prereq in data.get("suggested_prerequisites") or []:
                if prereq:
                    # Fetch top documents for each prerequisite skill (recommended resources)
                    try:
                        docs_query = """
                        MATCH (s:Skill {name: $skill})<-[:COVERS_TOPIC]-(d:Document)
                        RETURN d.id as id, d.title as title, d.type as type, d.rating as rating
                        ORDER BY d.rating DESC, d.views DESC
                        LIMIT 3
                        """
                        docs_result = db.run(docs_query, {"skill": prereq})
                        prereq_resources = [dict(r) for r in docs_result]
                    except Exception:
                        prereq_resources = []

                    # Fallback: text match on document topic/title if no graph edges
                    if not prereq_resources:
                        try:
                            fallback_query = """
                            MATCH (d:Document)
                            WHERE toLower(d.topic) CONTAINS toLower($skill)
                               OR toLower(d.title) CONTAINS toLower($skill)
                            RETURN d.id as id, d.title as title, d.type as type, d.rating as rating
                            ORDER BY d.rating DESC, d.views DESC
                            LIMIT 3
                            """
                            fb_result = db.run(fallback_query, {"skill": prereq})
                            prereq_resources = [dict(r) for r in fb_result]
                        except Exception:
                            pass

                    steps.append(
                        LearningStep(
                            skill=prereq,
                            level="Intermediate",
                            estimated_hours=20,
                            resources=prereq_resources,
                            mentors=[],
                            type="prerequisite",
                        )
                    )

            # Prepare target step resources with fallback if graph edges are missing
            target_resources = data.get("resources") or []
            if not target_resources:
                try:
                    fb_target_query = """
                    MATCH (d:Document)
                    WHERE toLower(d.topic) CONTAINS toLower($skill)
                       OR toLower(d.title) CONTAINS toLower($skill)
                    RETURN d.id as id, d.title as title, d.type as type, d.rating as rating
                    ORDER BY d.rating DESC, d.views DESC
                    LIMIT 5
                    """
                    fb_target_res = db.run(fb_target_query, {"skill": data.get("target_skill", request.target_skill)})
                    target_resources = [dict(r) for r in fb_target_res]
                except Exception:
                    target_resources = []

            steps.append(
                LearningStep(
                    skill=data.get("target_skill", request.target_skill),
                    level=data.get("difficulty", "Advanced"),
                    estimated_hours=40,
                    resources=target_resources,
                    mentors=data.get("mentors") or [],
                    type="target",
                )
            )

            difficulty = data.get("difficulty", "Advanced")
            suggested_prerequisites = data.get("suggested_prerequisites") or []

    except Exception:
        # Any Neo4j/driver error will trigger the heuristic fallback below.
        steps = []

    # --- Fallback strategy: simple heuristic path ---
    if not steps:
        for skill in request.current_skills:
            steps.append(
                LearningStep(
                    skill=skill,
                    level="Intermediate",
                    estimated_hours=20,
                    resources=[],
                    mentors=[],
                    type="prerequisite",
                )
            )

        if request.target_skill and request.target_skill not in request.current_skills:
            steps.append(
                LearningStep(
                    skill=request.target_skill,
                    level="Advanced",
                    estimated_hours=40,
                    resources=[],
                    mentors=[],
                    type="target",
                )
            )
        difficulty = difficulty or "Advanced"
        suggested_prerequisites = suggested_prerequisites or []

    return {
        "target_skill": request.target_skill,
        "total_steps": len(steps),
        "estimated_total_hours": sum(step.estimated_hours for step in steps),
        "steps": [step.dict() for step in steps],
        "difficulty": difficulty or "Advanced",
        "suggested_prerequisites": suggested_prerequisites,
    }


@router.get("/mentors/{skill}")
async def get_skill_mentors(
    skill: str,
    limit: int = Query(5, le=20),
    db=Depends(get_db)
):
    """
    Get mentors for a specific skill.
    Uses: Requête Filter with Aggregation
    """
    query = """
    MATCH (p:Person)-[:HAS_SKILL]->(s:Skill)
    WHERE s.name = $skill AND p.expertise_level >= 4
    OPTIONAL MATCH (p)-[:AUTHORED]->(d:Document)
    WITH p, s, count(d) as doc_count
    RETURN p.id as id, p.name as name, p.email as email,
           p.department as department, p.expertise_level as expertise_level,
           p.experience_years as experience_years, doc_count
    ORDER BY p.expertise_level DESC, doc_count DESC
    LIMIT $limit
    """
    
    result = db.run(query, {"skill": skill, "limit": limit})
    return [dict(record) for record in result]


@router.get("/skills/recommended")
async def get_recommended_skills(
    current_skills: List[str] = Query(..., description="List of current skill names"),
    limit: int = Query(5, le=20),
    db=Depends(get_db)
):
    """
    Get recommended next skills based on current skills.
    Uses: Requête Chemin + Aggregation
    """
    query = """
    MATCH (current:Skill)<-[:HAS_SKILL]-(p:Person)-[:HAS_SKILL]->(other:Skill)
    WHERE current.name IN $current_skills
      AND NOT other.name IN $current_skills
    WITH other.name as skill, other.category as category, 
         other.demand as demand, count(DISTINCT p) as co_occurrence
    ORDER BY co_occurrence DESC, demand DESC
    LIMIT $limit
    RETURN skill, category, demand, co_occurrence
    """
    
    result = db.run(query, {"current_skills": current_skills, "limit": limit})
    return [dict(record) for record in result]


@router.get("/skills/list")
async def get_all_skills(db=Depends(get_db)):
    """Get all unique skills from the graph."""
    query = "MATCH (s:Skill) RETURN DISTINCT s.name as name ORDER BY name"
    result = db.run(query)
    return [record["name"] for record in result if record["name"]]
