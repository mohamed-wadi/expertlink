import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Card,
    CardContent,
    Grid,
    CircularProgress,
    Chip,
    Paper,
    IconButton,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import CodeIcon from '@mui/icons-material/Code';
import FolderIcon from '@mui/icons-material/Folder';
import DescriptionIcon from '@mui/icons-material/Description';
import DevicesIcon from '@mui/icons-material/Devices';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
    BarChart,
    Bar,
    LabelList,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend,
} from 'recharts';
import { dashboardService } from '../services/api';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ec4899', '#3b82f6', '#8b5cf6'];

const SkillTick: React.FC<any> = ({ x, y, payload }) => {
    const label: string = payload?.value ?? '';
    const maxLen = 18;
    const display = label.length > maxLen ? `${label.slice(0, maxLen - 1)}…` : label;

    return (
        <text x={x} y={y} dy={4} textAnchor="end" fill="#e5e7eb" fontSize={11}>
            <title>{label}</title>
            {display}
        </text>
    );
};

const AnimatedNumber: React.FC<{ value?: number }> = ({ value = 0 }) => {
    const [display, setDisplay] = useState(0);

    useEffect(() => {
        let frame: number;
        const from = 0;
        const to = value;
        const duration = 600; // ms
        const start = performance.now();

        const animate = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            const current = Math.floor(from + (to - from) * progress);
            setDisplay(current);
            if (progress < 1) {
                frame = requestAnimationFrame(animate);
            }
        };

        frame = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frame);
    }, [value]);

    return <>{display.toLocaleString()}</>;
};

const Dashboard: React.FC = () => {
    const [stats, setStats] = useState<any>(null);
    const [topSkills, setTopSkills] = useState<any[]>([]);
    const [departments, setDepartments] = useState<any[]>([]);
    const [skillDistribution, setSkillDistribution] = useState<any[]>([]);
    const [projectStatus, setProjectStatus] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const [selectedSkillCategory, setSelectedSkillCategory] = useState<string | 'all'>('all');

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            const [statsRes, topSkillsRes, deptsRes, distRes, projectRes] = await Promise.all([
                dashboardService.getStats(),
                dashboardService.getTopSkills(10),
                dashboardService.getDepartments(),
                dashboardService.getSkillDistribution(),
                dashboardService.getProjectStatus(),
            ]);

            setStats(statsRes.data);
            setTopSkills(topSkillsRes.data);
            setDepartments(deptsRes.data);
            setSkillDistribution(distRes.data);
            setProjectStatus(projectRes.data);
            setLastUpdated(new Date());
        } catch (error) {
            console.error('Error loading dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const StatCard = ({ title, value, icon, color }: { title: string; value: number; icon: React.ReactNode; color: string }) => (
        <Card
            sx={{
                background: `linear-gradient(135deg, ${color}22 0%, ${color}11 100%)`,
                border: `1px solid ${color}33`,
                transition: 'all 0.3s ease',
                '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: `0 12px 30px ${color}33`,
                },
            }}
        >
            <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                            {title}
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 700, color }}>
                            <AnimatedNumber value={value} />
                        </Typography>
                    </Box>
                    <Box sx={{ color, opacity: 0.8 }}>
                        {icon}
                    </Box>
                </Box>
            </CardContent>
        </Card>
    );

    const uniqueSkillCategories = Array.from(
        new Set((topSkills || []).map((s: any) => s.category).filter(Boolean)),
    );

    const filteredTopSkills =
        selectedSkillCategory === 'all'
            ? topSkills
            : topSkills.filter((s: any) => s.category === selectedSkillCategory);

    if (loading && !stats) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
                <CircularProgress size={60} />
            </Box>
        );
    }

    return (
        <Box sx={{ p: 4 }}>
            <Typography
                variant="h2"
                sx={{
                    mb: 1,
                    background: 'linear-gradient(135deg, #3b82f6 0%, #22c55e 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                }}
            >
                Analytics Dashboard
            </Typography>
            <Box
                sx={{
                    mb: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                    flexWrap: 'wrap',
                }}
            >
                <Typography variant="body1" color="text.secondary">
                    Organization knowledge metrics and skill gap analysis
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {lastUpdated && (
                        <Typography variant="caption" color="text.secondary">
                            Updated {lastUpdated.toLocaleTimeString()}
                        </Typography>
                    )}
                    <IconButton
                        size="small"
                        onClick={loadDashboardData}
                        disabled={loading}
                        sx={{
                            borderRadius: 1.5,
                            border: '1px solid rgba(148,163,184,0.5)',
                            color: '#e5e7eb',
                        }}
                    >
                        <RefreshIcon
                            fontSize="small"
                            sx={{
                                transition: 'transform 0.4s ease',
                                transform: loading ? 'rotate(180deg)' : 'none',
                            }}
                        />
                    </IconButton>
                </Box>
            </Box>

            {/* Stats Cards */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
                    <StatCard
                        title="Total Experts"
                        value={stats?.persons}
                        icon={<PeopleIcon sx={{ fontSize: 40 }} />}
                        color="#6366f1"
                    />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
                    <StatCard
                        title="Skills"
                        value={stats?.skills}
                        icon={<CodeIcon sx={{ fontSize: 40 }} />}
                        color="#22c55e"
                    />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
                    <StatCard
                        title="Projects"
                        value={stats?.projects}
                        icon={<FolderIcon sx={{ fontSize: 40 }} />}
                        color="#f59e0b"
                    />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
                    <StatCard
                        title="Documents"
                        value={stats?.documents}
                        icon={<DescriptionIcon sx={{ fontSize: 40 }} />}
                        color="#ec4899"
                    />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
                    <StatCard
                        title="Technologies"
                        value={stats?.technologies}
                        icon={<DevicesIcon sx={{ fontSize: 40 }} />}
                        color="#3b82f6"
                    />
                </Grid>
            </Grid>

            <Grid container spacing={3}>
                {/* Top Skills Chart */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <Card sx={{ height: 400 }}>
                        <CardContent>
                            <Box
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 1,
                                    mb: 2,
                                }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <TrendingUpIcon color="primary" />
                                    <Typography variant="h6">Top Skills by Demand</Typography>
                                </Box>
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                    <Chip
                                        label="All"
                                        size="small"
                                        onClick={() => setSelectedSkillCategory('all')}
                                        color={selectedSkillCategory === 'all' ? 'primary' : 'default'}
                                        variant={selectedSkillCategory === 'all' ? 'filled' : 'outlined'}
                                    />
                                    {uniqueSkillCategories.slice(0, 4).map((category) => (
                                        <Chip
                                            key={category}
                                            label={category}
                                            size="small"
                                            onClick={() => setSelectedSkillCategory(category)}
                                            color={selectedSkillCategory === category ? 'primary' : 'default'}
                                            variant={selectedSkillCategory === category ? 'filled' : 'outlined'}
                                        />
                                    ))}
                                </Box>
                            </Box>
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart
                                    data={filteredTopSkills.slice(0, 8)}
                                    layout="vertical"
                                    margin={{ top: 8, right: 24, left: 8, bottom: 8 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                                    <XAxis type="number" stroke="#94a3b8" />
                                    <YAxis
                                        dataKey="name"
                                        type="category"
                                        width={160}
                                        tick={<SkillTick />}
                                    />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)' }}
                                    />
                                    <Bar
                                        dataKey="demand"
                                        fill="#6366f1"
                                        radius={[0, 4, 4, 0]}
                                        isAnimationActive
                                    >
                                        <LabelList
                                            dataKey="demand"
                                            position="right"
                                            fill="#e5e7eb"
                                            fontSize={11}
                                        />
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Skill Distribution Pie */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <Card sx={{ height: 400 }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                <CodeIcon color="secondary" />
                                <Typography variant="h6">Skills by Category</Typography>
                            </Box>
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={skillDistribution}
                                        dataKey="skill_count"
                                        nameKey="category"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={100}
                                        label={({ name, percent = 0 }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                                    >
                                        {skillDistribution.map((_, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)' }} />
                                </PieChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Department Stats */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <Card sx={{ height: 400 }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                <PeopleIcon color="info" />
                                <Typography variant="h6">Department Overview</Typography>
                            </Box>
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={departments.slice(0, 6)}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                                    <XAxis dataKey="department" stroke="#94a3b8" />
                                    <YAxis stroke="#94a3b8" />
                                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)' }} />
                                    <Legend />
                                    <Bar dataKey="person_count" name="Team Size" fill="#6366f1" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="avg_expertise" name="Avg Expertise" fill="#22c55e" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Project Status */}
                <Grid size={12}>
                    <Card>
                        <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                <FolderIcon sx={{ color: '#f59e0b' }} />
                                <Typography variant="h6">Project Status Overview</Typography>
                            </Box>
                            <Grid container spacing={2}>
                                {projectStatus.map((status, index) => (
                                    <Grid size={{ xs: 12, sm: 6, md: 3 }} key={status.status}>
                                        <Paper
                                            sx={{
                                                p: 2,
                                                textAlign: 'center',
                                                background: `linear-gradient(135deg, ${COLORS[index % COLORS.length]}22 0%, ${COLORS[index % COLORS.length]}11 100%)`,
                                                border: `1px solid ${COLORS[index % COLORS.length]}33`,
                                            }}
                                        >
                                            <Typography variant="h4" sx={{ color: COLORS[index % COLORS.length], fontWeight: 700 }}>
                                                {status.count}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                                                {status.status}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                Avg Budget: ${(status.avg_budget / 1000000).toFixed(1)}M
                                            </Typography>
                                        </Paper>
                                    </Grid>
                                ))}
                            </Grid>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>
        </Box>
    );
};

export default Dashboard;
