import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    Box,
    Typography,
    Card,
    CardContent,
    Grid,
    Button,
    CircularProgress,
    TextField,
    Chip,
    ToggleButtonGroup,
    ToggleButton,
    Paper,
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import CodeIcon from '@mui/icons-material/Code';
import FolderIcon from '@mui/icons-material/Folder';
import DescriptionIcon from '@mui/icons-material/Description';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import RefreshIcon from '@mui/icons-material/Refresh';
import ForceGraph3D from 'react-force-graph-3d';
import { graphService } from '../services/api';

interface GraphNode {
    id: string;
    label: string;
    type: string;
    properties?: any;
}

interface GraphLink {
    source: string;
    target: string;
    type: string;
}

interface GraphData {
    nodes: GraphNode[];
    links: GraphLink[];
}

const GraphVisualization: React.FC = () => {
    const [graphData, setGraphData] = useState<GraphData>({ nodes: [], links: [] });
    const [loading, setLoading] = useState(false);
    const [nodeFilter, setNodeFilter] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
    const [stats, setStats] = useState<any>(null);
    const fgRef = useRef<any>(null);

    useEffect(() => {
        const timer = setTimeout(() => {
            loadInitialGraph();
        }, 500);
        return () => clearTimeout(timer);
    }, [nodeFilter, searchQuery]);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            const response = await graphService.getStats();
            setStats(response.data);
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    };

    const loadInitialGraph = async () => {
        setLoading(true);
        try {
            const response = await graphService.getNodes(nodeFilter || undefined, 200, searchQuery || undefined);
            const nodes = response.data.nodes;

            // Create some random links for visualization
            const links: GraphLink[] = [];
            for (let i = 0; i < Math.min(nodes.length * 2, 300); i++) {
                const sourceIdx = Math.floor(Math.random() * nodes.length);
                const targetIdx = Math.floor(Math.random() * nodes.length);
                if (sourceIdx !== targetIdx) {
                    links.push({
                        source: nodes[sourceIdx].id,
                        target: nodes[targetIdx].id,
                        type: 'CONNECTED_TO',
                    });
                }
            }

            setGraphData({ nodes, links });
        } catch (error) {
            console.error('Error loading graph:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleNodeClick = useCallback(async (node: any) => {
        setSelectedNode(node);
        try {
            const response = await graphService.expand(node.id, 1);
            const newNodes = response.data.nodes.filter(
                (n: GraphNode) => !graphData.nodes.find((existing) => existing.id === n.id)
            );
            const newLinks = response.data.links;

            setGraphData((prev) => ({
                nodes: [...prev.nodes, ...newNodes],
                links: [...prev.links, ...newLinks],
            }));
        } catch (error) {
            console.error('Error expanding node:', error);
        }
    }, [graphData.nodes]);

    const getNodeColor = (node: GraphNode) => {
        const colors: { [key: string]: string } = {
            Person: '#6366f1',
            Skill: '#22c55e',
            Project: '#f59e0b',
            Document: '#ec4899',
            Technology: '#3b82f6',
        };
        return colors[node.type] || '#94a3b8';
    };

    const getNodeIcon = (type: string) => {
        const icons: { [key: string]: React.ReactElement } = {
            Person: <PersonIcon />,
            Skill: <CodeIcon />,
            Project: <FolderIcon />,
            Document: <DescriptionIcon />,
        };
        return icons[type] || <CodeIcon />;
    };

    const handleZoomIn = () => {
        if (fgRef.current) {
            const camera = fgRef.current.camera();
            camera.position.z *= 0.8;
        }
    };

    const handleZoomOut = () => {
        if (fgRef.current) {
            const camera = fgRef.current.camera();
            camera.position.z *= 1.2;
        }
    };

    return (
        <Box sx={{ p: 4, height: 'calc(100vh - 64px)' }}>
            <Grid container spacing={3} sx={{ height: '100%' }}>
                {/* Controls Panel */}
                <Grid size={{ xs: 12, md: 3 }}>
                    <Card sx={{ height: '100%', overflow: 'auto' }}>
                        <CardContent>
                            <Typography
                                variant="h5"
                                sx={{
                                    mb: 3,
                                    background: 'linear-gradient(135deg, #f59e0b 0%, #ec4899 100%)',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                }}
                            >
                                Graph Explorer
                            </Typography>

                            {/* Node Type Filter */}
                            <Typography variant="subtitle2" sx={{ mb: 1 }}>Filter by Type</Typography>
                            <ToggleButtonGroup
                                value={nodeFilter}
                                exclusive
                                onChange={(_, value) => setNodeFilter(value || '')}
                                sx={{ mb: 3, flexWrap: 'wrap' }}
                                size="small"
                            >
                                <ToggleButton value="">All</ToggleButton>
                                <ToggleButton value="Person">Person</ToggleButton>
                                <ToggleButton value="Skill">Skill</ToggleButton>
                                <ToggleButton value="Project">Project</ToggleButton>
                            </ToggleButtonGroup>

                            <TextField
                                fullWidth
                                size="small"
                                placeholder="Search node name..."
                                value={searchQuery}
                                onChange={(e: any) => setSearchQuery(e.target.value)}
                                sx={{ mb: 3 }}
                            />

                            <Button
                                fullWidth
                                variant="outlined"
                                startIcon={<RefreshIcon />}
                                onClick={loadInitialGraph}
                                sx={{ mb: 3 }}
                            >
                                Reload Graph
                            </Button>

                            {/* Zoom Controls */}
                            <Typography variant="subtitle2" sx={{ mb: 1 }}>Zoom</Typography>
                            <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
                                <Button variant="outlined" onClick={handleZoomIn}>
                                    <ZoomInIcon />
                                </Button>
                                <Button variant="outlined" onClick={handleZoomOut}>
                                    <ZoomOutIcon />
                                </Button>
                            </Box>

                            {/* Stats */}
                            {stats && (
                                <Box sx={{ mb: 3 }}>
                                    <Typography variant="subtitle2" sx={{ mb: 1 }}>Graph Stats</Typography>
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                        {stats.nodes?.map((s: any) => (
                                            <Chip
                                                key={s.type}
                                                label={`${s.type}: ${s.count}`}
                                                size="small"
                                                sx={{ backgroundColor: `${getNodeColor({ type: s.type } as GraphNode)}33` }}
                                            />
                                        ))}
                                    </Box>
                                </Box>
                            )}

                            {/* Selected Node Info */}
                            {selectedNode && (
                                <Paper sx={{ p: 2, backgroundColor: 'rgba(99, 102, 241, 0.1)' }}>
                                    <Typography variant="subtitle2" sx={{ mb: 1 }}>Selected Node</Typography>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                        {getNodeIcon(selectedNode.type)}
                                        <Typography variant="body2">{selectedNode.label}</Typography>
                                    </Box>
                                    <Chip
                                        label={selectedNode.type}
                                        size="small"
                                        sx={{ backgroundColor: `${getNodeColor(selectedNode)}33` }}
                                    />
                                </Paper>
                            )}

                            {/* Legend */}
                            <Box sx={{ mt: 3 }}>
                                <Typography variant="subtitle2" sx={{ mb: 1 }}>Legend</Typography>
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                                    {['Person', 'Skill', 'Project', 'Document', 'Technology'].map((type) => (
                                        <Box key={type} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Box
                                                sx={{
                                                    width: 12,
                                                    height: 12,
                                                    borderRadius: '50%',
                                                    backgroundColor: getNodeColor({ type } as GraphNode),
                                                }}
                                            />
                                            <Typography variant="caption">{type}</Typography>
                                        </Box>
                                    ))}
                                </Box>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Graph View */}
                <Grid size={{ xs: 12, md: 9 }}>
                    <Card sx={{ height: '100%', position: 'relative', overflow: 'hidden' }}>
                        {loading ? (
                            <Box
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    height: '100%',
                                }}
                            >
                                <CircularProgress size={60} />
                            </Box>
                        ) : (
                            <ForceGraph3D
                                ref={fgRef}
                                graphData={graphData}
                                nodeLabel={(node: any) => node.label}
                                nodeColor={(node: any) => getNodeColor(node)}
                                nodeRelSize={6}
                                linkColor={() => 'rgba(255, 255, 255, 0.2)'}
                                linkWidth={1}
                                backgroundColor="#0f172a"
                                onNodeClick={handleNodeClick}
                            />
                        )}
                    </Card>
                </Grid>
            </Grid>
        </Box>
    );
};

export default GraphVisualization;
