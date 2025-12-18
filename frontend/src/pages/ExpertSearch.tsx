import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    TextField,
    Card,
    CardContent,
    Grid,
    Chip,
    Avatar,
    InputAdornment,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    Slider,
    Button,
    CircularProgress,
    Fade,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import WorkIcon from '@mui/icons-material/Work';
import StarIcon from '@mui/icons-material/Star';
import DeleteIcon from '@mui/icons-material/Delete';
import { expertService, authService } from '../services/api';

interface Expert {
    id: string;
    name: string;
    email: string;
    department: string;
    role: string;
    location: string;
    experience_years: number;
    expertise_level: number;
}

const ExpertSearch: React.FC = () => {
    const [experts, setExperts] = useState<Expert[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [location, setLocation] = useState('');
    const [locations, setLocations] = useState<string[]>([]);
    const [department, setDepartment] = useState('');
    const [departments, setDepartments] = useState<string[]>([]);
    const [minLevel, setMinLevel] = useState<number>(1);
    const [minExperience, setMinExperience] = useState<number>(0);
    const [createOpen, setCreateOpen] = useState(false);
    const [creating, setCreating] = useState(false);
    const [newExpert, setNewExpert] = useState({
        name: '',
        email: '',
        department: '',
        role: '',
        location: '',
        experience_years: 0,
        expertise_level: 3,
    });

    useEffect(() => {
        loadFilters();
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            searchExperts();
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery, location, department, minLevel, minExperience]);

    const loadFilters = async () => {
        try {
            const [locRes, deptRes] = await Promise.all([
                expertService.getLocations(),
                expertService.getDepartments()
            ]);
            setLocations(locRes.data);
            setDepartments(deptRes.data);
        } catch (error) {
            console.error('Error loading filters:', error);
        }
    };

    const searchExperts = async () => {
        setLoading(true);
        try {
            const params: any = { limit: 20 };
            if (searchQuery) params.q = searchQuery;
            if (location) params.location = location;
            if (department) params.department = department;
            if (minLevel > 1) params.level = minLevel;
            if (minExperience > 0) params.experience = minExperience;

            const response = await expertService.search(params);
            setExperts(response.data);
        } catch (error) {
            console.error('Error searching experts:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        searchExperts();
    };

    const handleDeleteExpert = async (id: string) => {
        if (window.confirm('Are you sure you want to delete this expert?')) {
            try {
                await expertService.delete(id);
                setExperts(experts.filter(e => e.id !== id));
            } catch (error) {
                console.error('Error deleting expert:', error);
                alert('Failed to delete expert. Are you logged in?');
            }
        }
    };

    const getLevelColor = (level: number) => {
        const colors = ['#94a3b8', '#22c55e', '#3b82f6', '#f59e0b', '#ef4444'];
        return colors[level - 1] || colors[0];
    };

    const handleCreate = async () => {
        setCreating(true);
        try {
            await expertService.create(newExpert);
            setCreateOpen(false);
            setNewExpert({
                name: '',
                email: '',
                department: '',
                role: '',
                location: '',
                experience_years: 0,
                expertise_level: 3,
            });
            await searchExperts();
            await loadFilters();
        } catch (error: any) {
            console.error('Error creating expert:', error);
            if (error.response?.status !== 401) {
                alert('Failed to create expert: ' + (error.response?.data?.detail || error.message));
            }
        } finally {
            setCreating(false);
        }
    };

    return (
        <Box sx={{ p: 4 }}>
            <Typography
                variant="h2"
                sx={{
                    mb: 1,
                    background: 'linear-gradient(135deg, #6366f1 0%, #f472b6 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                }}
            >
                Expert Search
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                Find experts by skills, location, and experience level
            </Typography>

            {/* Search Form */}
            <Card sx={{ mb: 4, p: 3 }}>
                {authService.isAuthenticated() && (
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
                        <Button variant="outlined" onClick={() => setCreateOpen(true)}>Add Expert</Button>
                    </Box>
                )}
                <form onSubmit={handleSearch}>
                    <Grid container spacing={3} alignItems="center">
                        <Grid size={{ xs: 12, md: 3 }}>
                            <TextField
                                fullWidth
                                placeholder="Search name, role, or skill..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon color="primary" />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, md: 3 }}>
                            <FormControl fullWidth>
                                <InputLabel>Location</InputLabel>
                                <Select
                                    value={location}
                                    label="Location"
                                    onChange={(e) => setLocation(e.target.value)}
                                >
                                    <MenuItem value="">All Locations</MenuItem>
                                    {locations.map((loc) => (
                                        <MenuItem key={loc} value={loc}>{loc}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid size={{ xs: 12, md: 3 }}>
                            <FormControl fullWidth>
                                <InputLabel>Department</InputLabel>
                                <Select
                                    value={department}
                                    label="Department"
                                    onChange={(e: any) => setDepartment(e.target.value)}
                                >
                                    <MenuItem value="">All Departments</MenuItem>
                                    {departments.map((dept) => (
                                        <MenuItem key={dept} value={dept}>{dept}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid size={{ xs: 12, md: 3 }}>
                            <TextField
                                fullWidth
                                type="number"
                                label="Min Experience (years)"
                                value={minExperience}
                                onChange={(e) => setMinExperience(Number(e.target.value))}
                                inputProps={{ min: 0 }}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, md: 9 }}>
                            <Box sx={{ px: 2 }}>
                                <Typography variant="caption" color="text.secondary">Min Expertise Level: {minLevel}</Typography>
                                <Slider
                                    value={minLevel}
                                    onChange={(_, value) => setMinLevel(value as number)}
                                    min={1}
                                    max={5}
                                    marks
                                    valueLabelDisplay="auto"
                                    sx={{ mt: 1 }}
                                />
                            </Box>
                        </Grid>
                        <Grid size={{ xs: 12, md: 3 }}>
                            <Button
                                fullWidth
                                variant="contained"
                                type="submit"
                                size="large"
                                sx={{ height: 56 }}
                            >
                                Search
                            </Button>
                        </Grid>
                    </Grid>
                </form>
            </Card>

            <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Add Expert</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <TextField
                            label="Full Name"
                            value={newExpert.name}
                            onChange={(e) => setNewExpert({ ...newExpert, name: e.target.value })}
                            required
                            fullWidth
                        />
                        <TextField
                            label="Email"
                            type="email"
                            value={newExpert.email}
                            onChange={(e) => setNewExpert({ ...newExpert, email: e.target.value })}
                            required
                            fullWidth
                        />
                        <TextField
                            label="Department"
                            value={newExpert.department}
                            onChange={(e) => setNewExpert({ ...newExpert, department: e.target.value })}
                            required
                            fullWidth
                        />
                        <TextField
                            label="Role"
                            value={newExpert.role}
                            onChange={(e) => setNewExpert({ ...newExpert, role: e.target.value })}
                            required
                            fullWidth
                        />
                        <TextField
                            label="Location"
                            value={newExpert.location}
                            onChange={(e) => setNewExpert({ ...newExpert, location: e.target.value })}
                            required
                            fullWidth
                        />
                        <TextField
                            label="Years of Experience"
                            type="number"
                            value={newExpert.experience_years}
                            onChange={(e) => setNewExpert({ ...newExpert, experience_years: Number(e.target.value) })}
                            required
                            fullWidth
                        />
                        <Box>
                            <Typography gutterBottom>Expertise Level: {newExpert.expertise_level}</Typography>
                            <Slider
                                value={newExpert.expertise_level}
                                onChange={(_, value) => setNewExpert({ ...newExpert, expertise_level: value as number })}
                                min={1}
                                max={5}
                                marks
                            />
                        </Box>
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCreateOpen(false)} disabled={creating}>Cancel</Button>
                    <Button
                        onClick={handleCreate}
                        variant="contained"
                        disabled={creating || !newExpert.name || !newExpert.email}
                    >
                        {creating ? 'Saving...' : 'Save'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Results */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress size={60} />
                </Box>
            ) : (
                <Grid container spacing={3}>
                    {experts.map((expert, index) => (
                        <Grid size={{ xs: 12, md: 6, lg: 4 }} key={expert.id}>
                            <Fade in timeout={300 + index * 100}>
                                <Card
                                    sx={{
                                        height: '100%',
                                        transition: 'all 0.3s ease',
                                        '&:hover': {
                                            transform: 'translateY(-8px)',
                                            boxShadow: '0 20px 40px rgba(99, 102, 241, 0.3)',
                                        },
                                    }}
                                >
                                    <CardContent>
                                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                            <Avatar
                                                sx={{
                                                    width: 56,
                                                    height: 56,
                                                    background: 'linear-gradient(135deg, #6366f1 0%, #f472b6 100%)',
                                                    fontSize: '1.5rem',
                                                    mr: 2,
                                                }}
                                            >
                                                {expert.name.charAt(0)}
                                            </Avatar>
                                            <Box sx={{ flexGrow: 1 }}>
                                                <Typography variant="h6">{expert.name}</Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    {expert.role}
                                                </Typography>
                                            </Box>
                                            {authService.isAuthenticated() && (
                                                <Button
                                                    color="error"
                                                    size="small"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDeleteExpert(expert.id);
                                                    }}
                                                    sx={{ minWidth: 'auto', p: 1 }}
                                                >
                                                    <DeleteIcon />
                                                </Button>
                                            )}
                                        </Box>

                                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                                            <Chip
                                                icon={<WorkIcon />}
                                                label={expert.department}
                                                size="small"
                                                sx={{ backgroundColor: 'rgba(99, 102, 241, 0.2)' }}
                                            />
                                            <Chip
                                                icon={<LocationOnIcon />}
                                                label={expert.location}
                                                size="small"
                                                sx={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}
                                            />
                                        </Box>

                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                <StarIcon sx={{ color: getLevelColor(expert.expertise_level) }} />
                                                <Typography variant="body2">
                                                    Level {expert.expertise_level}
                                                </Typography>
                                            </Box>
                                            <Typography variant="body2" color="text.secondary">
                                                {expert.experience_years} years exp.
                                            </Typography>
                                        </Box>
                                    </CardContent>
                                </Card>
                            </Fade>
                        </Grid>
                    ))}
                </Grid>
            )}

            {!loading && experts.length === 0 && (
                <Box sx={{ textAlign: 'center', py: 8 }}>
                    <Typography variant="h6" color="text.secondary">
                        No experts found. Try adjusting your filters.
                    </Typography>
                </Box>
            )}
        </Box>
    );
};

export default ExpertSearch;
