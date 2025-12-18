from fastapi import APIRouter, Depends, Query
from typing import List, Optional
from ..database import get_db

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats")
async def get_global_stats(db=Depends(get_db)):
    """
    Get global platform statistics.
    Uses: Requête Aggregation (count, sum)
    """
    query = """
    MATCH (p:Person) WITH count(p) as person_count
    MATCH (s:Skill) WITH person_count, count(s) as skill_count
    MATCH (proj:Project) WITH person_count, skill_count, count(proj) as project_count
    MATCH (d:Document) WITH person_count, skill_count, project_count, count(d) as doc_count
    MATCH (t:Technology) WITH person_count, skill_count, project_count, doc_count, count(t) as tech_count
    RETURN person_count, skill_count, project_count, doc_count, tech_count,
           person_count + skill_count + project_count + doc_count + tech_count as total_nodes
    """
    
    result = db.run(query, {})
    record = result.single()
    
    # Get relationship count
    rel_query = "MATCH ()-[r]->() RETURN count(r) as rel_count"
    rel_result = db.run(rel_query, {})
    rel_record = rel_result.single()
    
    return {
        "persons": record["person_count"] if record else 0,
        "skills": record["skill_count"] if record else 0,
        "projects": record["project_count"] if record else 0,
        "documents": record["doc_count"] if record else 0,
        "technologies": record["tech_count"] if record else 0,
        "total_nodes": record["total_nodes"] if record else 0,
        "total_relationships": rel_record["rel_count"] if rel_record else 0
    }


@router.get("/top-skills")
async def get_top_skills(
    limit: int = Query(10, le=50),
    db=Depends(get_db)
):
    """
    Get top skills by demand and expert count.
    Uses: Requête Aggregation (count, order by)
    """
    query = """
    MATCH (s:Skill)
    OPTIONAL MATCH (p:Person)-[:HAS_SKILL]->(s)
    WITH s, count(p) as expert_count
    RETURN s.id as id, s.name as name, s.category as category,
           s.level as level, s.demand as demand, expert_count
    ORDER BY s.demand DESC, expert_count DESC
    LIMIT $limit
    """
    
    result = db.run(query, {"limit": limit})
    return [dict(record) for record in result]


@router.get("/skill-gaps")
async def get_skill_gaps(
    limit: int = Query(10, le=50),
    db=Depends(get_db)
):
    """
    Identify critical skill gaps (high demand, low supply).
    Uses: Requête Aggregation + Filter
    """
    query = """
    MATCH (s:Skill)
    WHERE s.demand >= 50
    OPTIONAL MATCH (p:Person)-[:HAS_SKILL]->(s)
    WHERE p.expertise_level >= 4
    WITH s, count(p) as expert_count
    WITH s, expert_count, s.demand - (expert_count * 10) as gap_score
    WHERE gap_score > 0
    RETURN s.id as id, s.name as name, s.category as category,
           s.demand as demand, expert_count, gap_score
    ORDER BY gap_score DESC
    LIMIT $limit
    """
    
    result = db.run(query, {"limit": limit})
    return [dict(record) for record in result]


@router.get("/departments")
async def get_department_stats(db=Depends(get_db)):
    """
    Get statistics by department.
    Uses: Requête Aggregation (GROUP BY equivalent)
    """
    query = """
    MATCH (p:Person)
    WITH p.department as department, count(p) as person_count,
         avg(p.experience_years) as avg_experience,
         avg(p.expertise_level) as avg_expertise
    RETURN department, person_count, 
           round(avg_experience * 10) / 10 as avg_experience,
           round(avg_expertise * 10) / 10 as avg_expertise
    ORDER BY person_count DESC
    """
    
    result = db.run(query, {})
    return [dict(record) for record in result]


@router.get("/skill-distribution")
async def get_skill_distribution(db=Depends(get_db)):
    """
    Get skill distribution by category.
    Uses: Requête Aggregation (category grouping)
    """
    query = """
    MATCH (s:Skill)
    OPTIONAL MATCH (p:Person)-[:HAS_SKILL]->(s)
    WITH s.category as category, count(DISTINCT s) as skill_count,
         count(DISTINCT p) as expert_count
    RETURN category, skill_count, expert_count
    ORDER BY skill_count DESC
    """
    
    result = db.run(query, {})
    return [dict(record) for record in result]


@router.get("/project-status")
async def get_project_status(db=Depends(get_db)):
    """
    Get project statistics by status.
    Uses: Requête Aggregation (status grouping)
    """
    query = """
    MATCH (proj:Project)
    WITH proj.status as status, count(proj) as count, 
         sum(proj.budget) as total_budget,
         avg(proj.budget) as avg_budget
    RETURN status, count, 
           total_budget,
           round(avg_budget) as avg_budget
    ORDER BY count DESC
    """
    
    result = db.run(query, {})
    return [dict(record) for record in result]


@router.get("/collaboration-rate")
async def get_collaboration_rate(db=Depends(get_db)):
    """
    Analyze inter-department collaboration.
    Uses: Requête Chemin (cross-department connections through projects)
    """
    query = """
    MATCH (p1:Person)-[:WORKS_ON]->(proj:Project)<-[:WORKS_ON]-(p2:Person)
    WHERE p1.department <> p2.department AND id(p1) < id(p2)
    WITH p1.department as dept1, p2.department as dept2, count(*) as collaborations
    RETURN dept1, dept2, collaborations
    ORDER BY collaborations DESC
    LIMIT 20
    """
    
    result = db.run(query, {})
    return [dict(record) for record in result]


@router.get("/knowledge-silos")
async def detect_knowledge_silos(db=Depends(get_db)):
    """
    Detect potential knowledge silos (skills held by few experts).
    Uses: Requête Aggregation + Filter
    """
    query = """
    MATCH (s:Skill)
    WHERE s.demand >= 30
    OPTIONAL MATCH (p:Person)-[:HAS_SKILL]->(s)
    WITH s, collect(DISTINCT p.id) as experts, count(DISTINCT p) as expert_count
    WHERE expert_count <= 2
    RETURN s.id as id, s.name as name, s.category as category,
           s.demand as demand, expert_count, experts
    ORDER BY s.demand DESC
    LIMIT 20
    """
    
    result = db.run(query, {})
    return [dict(record) for record in result]
