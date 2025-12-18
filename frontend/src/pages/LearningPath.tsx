import React, { useState, useEffect } from 'react';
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
    Stepper,
    Step,
    StepLabel,
    StepContent,
    Avatar,
    Paper,
    Autocomplete,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import PersonIcon from '@mui/icons-material/Person';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import { learningService, documentService } from '../services/api';

interface LearningStep {
    skill: string;
    level: string;
    estimated_hours: number;
    resources: Array<{ id: string; title: string; type: string; rating: number }>;
    mentors: Array<{ id: string; name: string; level: number; department: string }>;
    type?: string;
}

interface LearningPath {
    target_skill: string;
    total_steps: number;
    estimated_total_hours: number;
    steps: LearningStep[];
    difficulty?: string;
    suggested_prerequisites?: string[];
}

const LearningPathPage: React.FC = () => {
    const [currentSkills, setCurrentSkills] = useState<string[]>([]);
    const [targetSkill, setTargetSkill] = useState('');
    const [learningPath, setLearningPath] = useState<LearningPath | null>(null);
    const [loading, setLoading] = useState(false);
    const [recommendedSkills, setRecommendedSkills] = useState<any[]>([]);
    const [activeStep, setActiveStep] = useState(0);
    const [viewOpen, setViewOpen] = useState(false);
    const [viewLoading, setViewLoading] = useState(false);
    const [viewTitle, setViewTitle] = useState('');
    const [viewContent, setViewContent] = useState('');

    const [skillOptions, setSkillOptions] = useState<string[]>([]);

    useEffect(() => {
        loadSkills();
    }, []);

    const loadSkills = async () => {
        try {
            const response = await learningService.getSkills();
            setSkillOptions(response.data);
        } catch (error) {
            console.error('Error loading skills:', error);
        }
    };

    useEffect(() => {
        if (currentSkills.length > 0) {
            loadRecommendations();
        }
    }, [currentSkills]);

    const loadRecommendations = async () => {
        try {
            const response = await learningService.getRecommendedSkills(currentSkills, 5);
            setRecommendedSkills(response.data);
        } catch (error) {
            console.error('Error loading recommendations:', error);
        }
    };

    const openResource = async (resource: { id: string; title: string }) => {
        setViewTitle(resource.title);
        setViewContent('');
        setViewOpen(true);
        setViewLoading(true);
        try {
            const res = await documentService.getById(resource.id);
            setViewContent(res.data?.content || '(No content)');
        } catch (error) {
            console.error('Error loading document content:', error);
            setViewContent('(Failed to load content)');
        } finally {
            setViewLoading(false);
        }
    };

    const generatePath = async () => {
        if (!targetSkill) return;

        setLoading(true);
        try {
            const response = await learningService.generatePath(currentSkills, targetSkill);
            setLearningPath(response.data);
            setActiveStep(0);
        } catch (error) {
            console.error('Error generating path:', error);
        } finally {
            setLoading(false);
        }
    };

    const getLevelColor = (level: string) => {
        const colors: { [key: string]: string } = {
            Beginner: '#22c55e',
            Intermediate: '#f59e0b',
            Advanced: '#ef4444',
            Expert: '#6366f1',
        };
        return colors[level] || '#94a3b8';
    };

    // Totals for header chips
    const totalResources = learningPath?.steps?.reduce((acc, s) => acc + (s.resources?.length || 0), 0) || 0;
    const totalMentors = learningPath?.steps?.reduce((acc, s) => acc + (s.mentors?.length || 0), 0) || 0;

    return (
        <Box sx={{ p: 4 }}>
            <Typography
                variant="h2"
                sx={{
                    mb: 1,
                    background: 'linear-gradient(135deg, #ec4899 0%, #f59e0b 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                }}
            >
                Learning Path Generator
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                Create personalized skill development paths with mentors and resources
            </Typography>

            <Grid container spacing={4}>
                {/* Input Section */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <Card sx={{ height: '100%' }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                                <SchoolIcon color="primary" />
                                <Typography variant="h6">Configure Your Path</Typography>
                            </Box>
                            <Typography variant="subtitle2" sx={{ mb: 1 }}>Your Current Skills</Typography>
                            <Autocomplete
                                multiple
                                options={skillOptions}
                                value={currentSkills}
                                onChange={(_, value) => setCurrentSkills(value)}
                                renderTags={(value, getTagProps) =>
                                    value.map((option, index) => (
                                        <Chip
                                            label={option}
                                            {...getTagProps({ index })}
                                            sx={{ backgroundColor: 'rgba(99, 102, 241, 0.2)' }}
                                        />
                                    ))
                                }
                                renderInput={(params) => (
                                    <TextField {...params} placeholder="Select your skills" />
                                )}
                                sx={{ mb: 3 }}
                            />

                            <Typography variant="subtitle2" sx={{ mb: 1 }}>Target Skill</Typography>
                            <Autocomplete
                                options={skillOptions}
                                value={targetSkill}
                                onChange={(_, value) => setTargetSkill(value || '')}
                                renderInput={(params) => (
                                    <TextField {...params} placeholder="What do you want to learn?" />
                                )}
                                sx={{ mb: 3 }}
                            />

                            <Button
                                fullWidth
                                variant="contained"
                                size="large"
                                startIcon={<RocketLaunchIcon />}
                                onClick={generatePath}
                                disabled={!targetSkill || loading}
                                sx={{ mb: 3 }}
                            >
                                {loading ? 'Generating...' : 'Generate Learning Path'}
                            </Button>

                            {/* Recommended Skills */}
                            {recommendedSkills.length > 0 && (
                                <Box>
                                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                                        Recommended Next Skills
                                    </Typography>
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                        {recommendedSkills.map((skill) => (
                                            <Chip
                                                key={skill.skill}
                                                label={skill.skill}
                                                onClick={() => setTargetSkill(skill.skill)}
                                                sx={{
                                                    backgroundColor: 'rgba(34, 197, 94, 0.2)',
                                                    cursor: 'pointer',
                                                    '&:hover': { backgroundColor: 'rgba(34, 197, 94, 0.3)' },
                                                }}
                                            />
                                        ))}
                                    </Box>
                                </Box>
                            )}
                        </CardContent>
                    </Card>
                </Grid>

                {/* Learning Path Display */}
                <Grid size={{ xs: 12, md: 8 }}>
                    {loading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                            <CircularProgress size={60} />
                        </Box>
                    ) : learningPath ? (
                        <Card>
                            <CardContent>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                                    <Typography variant="h5">
                                        Path to <span style={{ color: '#6366f1' }}>{learningPath.target_skill}</span>
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 2 }}>
                                        {learningPath.difficulty && (
                                            <Chip
                                                label={learningPath.difficulty}
                                                sx={{
                                                    backgroundColor: `${getLevelColor(learningPath.difficulty)}33`,
                                                    color: getLevelColor(learningPath.difficulty),
                                                }}
                                            />
                                        )}
                                        <Chip
                                            icon={<AccessTimeIcon />}
                                            label={`${learningPath.estimated_total_hours}h total`}
                                            color="primary"
                                        />
                                        <Chip
                                            label={`${learningPath.total_steps} steps`}
                                            color="secondary"
                                        />
                                        {totalResources > 0 && (
                                            <Chip
                                                icon={<MenuBookIcon />}
                                                label={`${totalResources} resources`}
                                                sx={{ backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#166534' }}
                                            />
                                        )}
                                        {totalMentors > 0 && (
                                            <Chip
                                                icon={<PersonIcon />}
                                                label={`${totalMentors} mentors`}
                                                sx={{ backgroundColor: 'rgba(99, 102, 241, 0.15)', color: '#3730a3' }}
                                            />
                                        )}
                                    </Box>
                                </Box>

                                {learningPath.suggested_prerequisites && learningPath.suggested_prerequisites.length > 0 && (
                                    <Paper sx={{ p: 2, mb: 2, backgroundColor: 'rgba(34, 197, 94, 0.06)' }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                            <SchoolIcon sx={{ fontSize: 18 }} />
                                            <Typography variant="subtitle2">Suggested Prerequisites</Typography>
                                        </Box>
                                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                            {learningPath.suggested_prerequisites.map((p) => (
                                                <Chip key={p} label={p} sx={{ backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#166534' }} />
                                            ))}
                                        </Box>
                                    </Paper>
                                )}

                                <Stepper activeStep={activeStep} orientation="vertical">
                                    {learningPath.steps.map((step, index) => (
                                        <Step key={step.skill}>
                                            <StepLabel
                                                onClick={() => setActiveStep(index)}
                                                sx={{ cursor: 'pointer' }}
                                            >
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Typography variant="subtitle1">{step.skill}</Typography>
                                                    <Chip
                                                        label={step.level}
                                                        size="small"
                                                        sx={{
                                                            backgroundColor: `${getLevelColor(step.level)}33`,
                                                            color: getLevelColor(step.level),
                                                        }}
                                                    />
                                                    {step.type && (
                                                        <Chip
                                                            label={step.type === 'prerequisite' ? 'Prerequisite' : 'Target'}
                                                            size="small"
                                                            sx={{
                                                                backgroundColor: step.type === 'prerequisite' ? 'rgba(34, 197, 94, 0.15)' : 'rgba(99, 102, 241, 0.15)',
                                                                color: step.type === 'prerequisite' ? '#22c55e' : '#6366f1',
                                                            }}
                                                        />
                                                    )}
                                                    <Typography variant="caption" color="text.secondary">
                                                        ~{step.estimated_hours}h
                                                    </Typography>
                                                    {step.resources.length > 0 && (
                                                        <Chip
                                                            icon={<MenuBookIcon sx={{ fontSize: 16 }} />}
                                                            label={`${step.resources.length} resources`}
                                                            size="small"
                                                            sx={{ backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#166534' }}
                                                        />
                                                    )}
                                                    {step.mentors.length > 0 && (
                                                        <Chip
                                                            icon={<PersonIcon sx={{ fontSize: 16 }} />}
                                                            label={`${step.mentors.length} mentors`}
                                                            size="small"
                                                            sx={{ backgroundColor: 'rgba(99, 102, 241, 0.15)', color: '#3730a3' }}
                                                        />
                                                    )}
                                                </Box>
                                            </StepLabel>
                                            <StepContent>
                                                <Grid container spacing={2}>
                                                    {/* Resources */}
                                                    {step.resources.length > 0 && (
                                                        <Grid size={{ xs: 12, md: 6 }}>
                                                            <Paper sx={{ p: 2, backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                                                    <MenuBookIcon sx={{ fontSize: 18 }} />
                                                                    <Typography variant="subtitle2">Resources</Typography>
                                                                </Box>
                                                                {step.resources.map((resource) => (
                                                                    <Box
                                                                        key={resource.id}
                                                                        onClick={() => openResource(resource)}
                                                                        sx={{ mb: 1, p: 1, borderRadius: 1, cursor: 'pointer', '&:hover': { backgroundColor: 'rgba(34, 197, 94, 0.15)' } }}
                                                                    >
                                                                        <Typography variant="body2">{resource.title}</Typography>
                                                                        <Typography variant="caption" color="text.secondary">
                                                                            {resource.type} • ★ {resource.rating?.toFixed(1) || 'N/A'}
                                                                        </Typography>
                                                                    </Box>
                                                                ))}
                                                            </Paper>
                                                        </Grid>
                                                    )}

                                                    {/* Mentors */}
                                                    {step.mentors.length > 0 && (
                                                        <Grid size={{ xs: 12, md: 6 }}>
                                                            <Paper sx={{ p: 2, backgroundColor: 'rgba(99, 102, 241, 0.1)' }}>
                                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                                                    <PersonIcon sx={{ fontSize: 18 }} />
                                                                    <Typography variant="subtitle2">Mentors</Typography>
                                                                </Box>
                                                                {step.mentors.map((mentor) => (
                                                                    <Box key={mentor.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                                                        <Avatar sx={{ width: 24, height: 24, fontSize: 12 }}>
                                                                            {mentor.name?.charAt(0) || '?'}
                                                                        </Avatar>
                                                                        <Box>
                                                                            <Typography variant="body2">{mentor.name}</Typography>
                                                                            <Typography variant="caption" color="text.secondary">
                                                                                Level {mentor.level} • {mentor.department}
                                                                            </Typography>
                                                                        </Box>
                                                                    </Box>
                                                                ))}
                                                            </Paper>
                                                        </Grid>
                                                    )}
                                                </Grid>

                                                <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                                                    {index < learningPath.steps.length - 1 && (
                                                        <Button
                                                            variant="contained"
                                                            size="small"
                                                            onClick={() => setActiveStep(index + 1)}
                                                        >
                                                            Next Step
                                                        </Button>
                                                    )}
                                                    {index > 0 && (
                                                        <Button
                                                            variant="outlined"
                                                            size="small"
                                                            onClick={() => setActiveStep(index - 1)}
                                                        >
                                                            Previous
                                                        </Button>
                                                    )}
                                                </Box>
                                            </StepContent>
                                        </Step>
                                    ))}
                                </Stepper>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <CardContent sx={{ textAlign: 'center' }}>
                                <SchoolIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                                <Typography variant="h6" color="text.secondary">
                                    Select a target skill to generate your learning path
                                </Typography>
                            </CardContent>
                        </Card>
                    )}
                </Grid>
            </Grid>
            <Dialog open={viewOpen} onClose={() => setViewOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle>{viewTitle}</DialogTitle>
                <DialogContent dividers>
                    {viewLoading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                            <CircularProgress />
                        </Box>
                    ) : (
                        <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                            {viewContent || '(No content)'}
                        </Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setViewOpen(false)}>Close</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default LearningPathPage;
