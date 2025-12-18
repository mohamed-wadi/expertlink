from fastapi import APIRouter, Depends, Query, HTTPException
from typing import List, Optional
from ..database import get_db

router = APIRouter(prefix="/api/graph", tags=["graph"])


@router.get("/nodes")
async def get_graph_nodes(
    node_type: Optional[str] = Query(None, description="Filter by node type"),
    q: Optional[str] = Query(None, description="Search nodes by name/title"),
    limit: int = Query(100, le=500),
    db=Depends(get_db)
):
    """
    Get nodes for 3D graph visualization with filters.
    """
    conditions = []
    params = {"limit": limit}
    
    label_node = f":{node_type}" if node_type else ""
    query_base = f"MATCH (n{label_node})"
    
    if not node_type:
        conditions.append("(n:Person OR n:Skill OR n:Project OR n:Document)")
        
    if q:
        conditions.append("(toLower(n.name) CONTAINS toLower($q) OR toLower(n.title) CONTAINS toLower($q))")
        params["q"] = q
        
    query = query_base
    if conditions:
        query += " WHERE " + " AND ".join(conditions)
        
    query += """
    RETURN n.id as id, 
           COALESCE(n.name, n.title) as label,
           labels(n)[0] as type,
           properties(n) as properties
    LIMIT $limit
    """
    
    result = db.run(query, params)
    nodes = [dict(record) for record in result]
    return {"nodes": nodes}


@router.get("/expand/{node_id}")
async def expand_node(
    node_id: str,
    hops: int = Query(1, ge=1, le=3),
    db=Depends(get_db)
):
    """
    Expand node connections for visualization.
    Uses: Requête Chemin (variable length path)
    """
    query = """
    MATCH (center {id: $id})
    MATCH (center)-[r*1..""" + str(hops) + """]-(connected)
    WHERE connected:Person OR connected:Skill OR connected:Project OR connected:Document
    WITH center, connected, r
    RETURN DISTINCT 
        collect(DISTINCT {
            id: connected.id,
            label: COALESCE(connected.name, connected.title),
            type: labels(connected)[0]
        }) as nodes,
        [{
            id: center.id,
            label: COALESCE(center.name, center.title),
            type: labels(center)[0]
        }] as center_node
    """
    
    result = db.run(query, {"id": node_id})
    record = result.single()
    
    if not record:
        return {"nodes": [], "links": []}
    
    # Get links separately
    link_query = """
    MATCH (center {id: $id})-[r]-(connected)
    WHERE connected:Person OR connected:Skill OR connected:Project OR connected:Document
    RETURN DISTINCT center.id as source, connected.id as target, type(r) as type
    """
    
    link_result = db.run(link_query, {"id": node_id})
    links = [dict(r) for r in link_result]
    
    all_nodes = record["center_node"] + record["nodes"]
    return {"nodes": all_nodes, "links": links}


@router.get("/path")
async def find_path(
    from_id: str = Query(..., description="Source node ID"),
    to_id: str = Query(..., description="Target node ID"),
    db=Depends(get_db)
):
    """
    Find shortest path between two nodes.
    Uses: Requête Chemin (shortestPath)
    """
    query = """
    MATCH (start {id: $from_id}), (end {id: $to_id})
    MATCH path = shortestPath((start)-[*..6]-(end))
    WITH nodes(path) as pathNodes, relationships(path) as pathRels
    RETURN 
        [n IN pathNodes | {
            id: n.id,
            label: COALESCE(n.name, n.title),
            type: labels(n)[0]
        }] as nodes,
        [r IN pathRels | {
            source: startNode(r).id,
            target: endNode(r).id,
            type: type(r)
        }] as links,
        length(path) as path_length
    """
    
    result = db.run(query, {"from_id": from_id, "to_id": to_id})
    record = result.single()
    
    if not record:
        raise HTTPException(status_code=404, detail="No path found between nodes")
    
    return dict(record)


@router.get("/stats")
async def get_graph_stats(db=Depends(get_db)):
    """
    Get graph statistics.
    Uses: Requête Aggregation (count)
    """
    query = """
    MATCH (n)
    WITH labels(n)[0] as type, count(*) as count
    RETURN collect({type: type, count: count}) as node_counts
    """
    
    result = db.run(query, {})
    record = result.single()
    
    rel_query = """
    MATCH ()-[r]->()
    WITH type(r) as type, count(*) as count
    RETURN collect({type: type, count: count}) as rel_counts
    """
    
    rel_result = db.run(rel_query, {})
    rel_record = rel_result.single()
    
    return {
        "nodes": record["node_counts"] if record else [],
        "relationships": rel_record["rel_counts"] if rel_record else []
    }
