# ExpertLink Intelligent

Knowledge Cartography Platform for Expert Discovery & Learning Paths

## Tech Stack

- **Backend**: FastAPI + Python 3.11+
- **Database**: Neo4j (Graph Database)
- **Frontend**: React 18 + TypeScript + Material-UI
- **Visualization**: react-force-graph-3d, Recharts

## Features

1. **Expert Search** - Find experts by skills, location, experience
2. **Document Search** - Full-text search with NLP
3. **Graph Visualization** - 3D interactive knowledge graph
4. **Learning Paths** - Personalized skill development plans
5. **Analytics Dashboard** - Skill gap analysis and metrics

## Quick Start

### 1. Setup Neo4j

Install Neo4j and start the database:
```bash
# Using Docker
docker run -d --name neo4j \
  -p 7474:7474 -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/password \
  neo4j:latest
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Import data into Neo4j
python scripts/import_data.py

# Run API server
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

### 4. Access the Application

- **Frontend**: http://localhost:5173
- **API Docs**: http://localhost:8000/docs
- **Neo4j Browser**: http://localhost:7474

## Neo4j Query Types

The project implements all required Neo4j query types:

| Type | Example |
|------|---------|
| Requête Simple | `MATCH (p:Person) RETURN p LIMIT 10` |
| Requête Chemin | `MATCH path = shortestPath((a:Person)-[*]-(b:Skill)) RETURN path` |
| Requête Aggregation | `MATCH (p:Person)-[:HAS_SKILL]->(s:Skill) RETURN s.name, count(p)` |
| Requête Filter | `MATCH (p:Person) WHERE p.expertise_level >= 4 RETURN p` |
| Requête Modification | `MATCH (p:Person {id: $id}) SET p.name = $name RETURN p` |

## Project Structure

```
ExpertLink/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app
│   │   ├── database.py      # Neo4j connection
│   │   ├── config.py        # Settings
│   │   ├── models/          # Pydantic models
│   │   └── routers/         # API endpoints
│   └── scripts/
│       └── import_data.py   # Data import
├── frontend/
│   ├── src/
│   │   ├── pages/           # React pages
│   │   ├── components/      # Reusable components
│   │   ├── services/        # API client
│   │   └── theme/           # MUI theme
│   └── package.json
└── data/                     # JSONL data files
```

## License

MIT License - Université 2025/2026
