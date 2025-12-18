import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    TextField,
    Card,
    CardContent,
    Grid,
    Chip,
    InputAdornment,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    Button,
    CircularProgress,
    Rating,
    Fade,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import DescriptionIcon from '@mui/icons-material/Description';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PersonIcon from '@mui/icons-material/Person';
import DeleteIcon from '@mui/icons-material/Delete';
import { documentService, authService } from '../services/api';

interface Document {
    id: string;
    title: string;
    type: string;
    topic: string;
    author: string;
    date: string;
    views: number;
    rating: number;
    content?: string;
}

const DocumentSearch: React.FC = () => {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [docType, setDocType] = useState('');
    const [types, setTypes] = useState<string[]>([]);
    const [minRating, setMinRating] = useState<number>(0);
    const [createOpen, setCreateOpen] = useState(false);
    const [creating, setCreating] = useState(false);
    const [newDoc, setNewDoc] = useState({
        title: '',
        type: '',
        topic: '',
        author: '',
        date: '',
        rating: 3.5 as number,
        views: 0 as number,
        content: '',
    });

    const [viewOpen, setViewOpen] = useState(false);
    const [viewDocTitle, setViewDocTitle] = useState('');
    const [viewContent, setViewContent] = useState('');
    const [viewLoading, setViewLoading] = useState(false);

    useEffect(() => {
        loadTypes();
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            searchDocuments();
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery, docType, minRating]);

    const loadTypes = async () => {
        try {
            const response = await documentService.getTypes();
            setTypes(response.data);
        } catch (error) {
            console.error('Error loading types:', error);
        }
    };

    const searchDocuments = async () => {
        setLoading(true);
        try {
            const params: any = { limit: 100 };
            if (searchQuery) params.q = searchQuery;
            if (docType) params.type = docType;
            if (minRating > 0) params.min_rating = minRating;

            const response = await documentService.search(params);
            setDocuments(response.data);
        } catch (error) {
            console.error('Error searching documents:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async () => {
        if (!newDoc.title || !newDoc.type || !newDoc.topic || !newDoc.author) return;
        setCreating(true);
        try {
            const payload = {
                ...newDoc,
                date: newDoc.date || null,
            };
            await documentService.create(payload as any);
            setCreateOpen(false);
            setNewDoc({ title: '', type: '', topic: '', author: '', date: '', rating: 3.5, views: 0, content: '' });
            await searchDocuments();
            await loadTypes(); // This was already here, ensuring it remains.
        } catch (error: any) {
            console.error('Error creating document:', error);
            if (error.response?.status !== 401) {
                alert('Failed to create document: ' + (error.response?.data?.detail || error.message));
            }
        } finally {
            setCreating(false);
        }
    };

    const openView = async (doc: Document) => {
        setViewDocTitle(doc.title);
        setViewContent(doc.content || '');
        setViewOpen(true);
        if (!doc.content) {
            setViewLoading(true);
            try {
                const res = await documentService.getById(doc.id);
                setViewContent(res.data?.content || '(No content)');
            } catch (e) {
                console.error('Error loading document:', e);
                setViewContent('(Failed to load content)');
            } finally {
                setViewLoading(false);
            }
        }
    };

    const closeView = () => setViewOpen(false);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        searchDocuments();
    };

    const handleDeleteDocument = async (id: string) => {
        if (window.confirm('Are you sure you want to delete this document?')) {
            try {
                await documentService.delete(id);
                setDocuments(documents.filter(d => d.id !== id));
            } catch (error) {
                console.error('Error deleting document:', error);
                alert('Failed to delete document. Are you logged in?');
            }
        }
    };

    const getTypeColor = (type: string) => {
        const colors: { [key: string]: string } = {
            'Guide': '#6366f1',
            'Report': '#22c55e',
            'Tutorial': '#f59e0b',
            'Article': '#ec4899',
            'Documentation': '#3b82f6',
        };
        return colors[type] || '#94a3b8';
    };

    return (
        <Box sx={{ p: 4 }}>
            <Typography
                variant="h2"
                sx={{
                    mb: 1,
                    background: 'linear-gradient(135deg, #22c55e 0%, #6366f1 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                }}
            >
                Document Search
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                Discover knowledge resources, guides, and reports
            </Typography>

            {/* Search Form */}
            <Card sx={{ mb: 4, p: 3 }}>
                {authService.isAuthenticated() && (
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
                        <Button variant="outlined" onClick={() => setCreateOpen(true)}>Add Document</Button>
                    </Box>
                )}
                <form onSubmit={handleSearch}>
                    <Grid container spacing={3} alignItems="center">
                        <Grid size={{ xs: 12, md: 4 }}>
                            <TextField
                                fullWidth
                                placeholder="Search documents..."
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
                                <InputLabel>Document Type</InputLabel>
                                <Select
                                    value={docType}
                                    label="Document Type"
                                    onChange={(e) => setDocType(e.target.value)}
                                >
                                    <MenuItem value="">All Types</MenuItem>
                                    {types.map((type) => (
                                        <MenuItem key={type} value={type}>{type}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid size={{ xs: 12, md: 3 }}>
                            <Box>
                                <Typography gutterBottom>Min Rating</Typography>
                                <Rating
                                    value={minRating}
                                    onChange={(_, value) => setMinRating(value || 0)}
                                    precision={0.5}
                                    size="large"
                                />
                            </Box>
                        </Grid>
                        <Grid size={{ xs: 12, md: 2 }}>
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
                <DialogTitle>Add Document</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <TextField
                            label="Title"
                            value={newDoc.title}
                            onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
                            required
                            fullWidth
                        />
                        <FormControl fullWidth>
                            <InputLabel>Type</InputLabel>
                            <Select
                                label="Type"
                                value={newDoc.type}
                                onChange={(e) => setNewDoc({ ...newDoc, type: String(e.target.value) })}
                            >
                                {types.map((t) => (
                                    <MenuItem key={t} value={t}>{t}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        <TextField
                            label="Topic"
                            value={newDoc.topic}
                            onChange={(e) => setNewDoc({ ...newDoc, topic: e.target.value })}
                            required
                            fullWidth
                        />
                        <TextField
                            label="Author"
                            value={newDoc.author}
                            onChange={(e) => setNewDoc({ ...newDoc, author: e.target.value })}
                            required
                            fullWidth
                        />
                        <TextField
                            label="Date"
                            type="date"
                            InputLabelProps={{ shrink: true }}
                            value={newDoc.date}
                            onChange={(e) => setNewDoc({ ...newDoc, date: e.target.value })}
                            fullWidth
                        />
                        <Box>
                            <Typography gutterBottom>Rating</Typography>
                            <Rating
                                value={newDoc.rating}
                                precision={0.5}
                                onChange={(_, value) => setNewDoc({ ...newDoc, rating: value || 0 })}
                            />
                        </Box>
                        <TextField
                            label="Views"
                            type="number"
                            inputProps={{ min: 0 }}
                            value={newDoc.views}
                            onChange={(e) => setNewDoc({ ...newDoc, views: Number(e.target.value) })}
                            fullWidth
                        />
                        <TextField
                            label="Content"
                            value={newDoc.content}
                            onChange={(e) => setNewDoc({ ...newDoc, content: e.target.value })}
                            fullWidth
                            multiline
                            minRows={4}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCreateOpen(false)} disabled={creating}>Cancel</Button>
                    <Button onClick={handleCreate} variant="contained" disabled={creating || !newDoc.title || !newDoc.type || !newDoc.topic || !newDoc.author}>
                        {creating ? 'Saving...' : 'Save'}
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog open={viewOpen} onClose={closeView} maxWidth="md" fullWidth>
                <DialogTitle>{viewDocTitle}</DialogTitle>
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
                    <Button onClick={closeView}>Close</Button>
                </DialogActions>
            </Dialog>

            {/* Results */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress size={60} />
                </Box>
            ) : (
                <Grid container spacing={3}>
                    {documents.map((doc, index) => (
                        <Grid size={{ xs: 12, md: 6 }} key={doc.id}>
                            <Fade in timeout={300 + index * 100}>
                                <Card
                                    onClick={() => openView(doc)}
                                    sx={{
                                        height: '100%',
                                        transition: 'all 0.3s ease',
                                        cursor: 'pointer',
                                    }}
                                >
                                    <CardContent>
                                        <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
                                            <Box
                                                sx={{
                                                    width: 48,
                                                    height: 48,
                                                    borderRadius: 2,
                                                    background: `linear-gradient(135deg, ${getTypeColor(doc.type)} 0%, ${getTypeColor(doc.type)}88 100%)`,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    mr: 2,
                                                }}
                                            >
                                                <DescriptionIcon sx={{ color: 'white' }} />
                                            </Box>
                                            <Box sx={{ flex: 1 }}>
                                                <Typography variant="h6" sx={{ mb: 0.5 }}>
                                                    {doc.title}
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary" noWrap>
                                                    {doc.topic}
                                                </Typography>
                                            </Box>
                                            {authService.isAuthenticated() && (
                                                <Button
                                                    color="error"
                                                    size="small"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDeleteDocument(doc.id);
                                                    }}
                                                    sx={{ minWidth: 'auto', p: 1 }}
                                                >
                                                    <DeleteIcon />
                                                </Button>
                                            )}
                                        </Box>

                                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                                            <Chip
                                                label={doc.type}
                                                size="small"
                                                sx={{ backgroundColor: `${getTypeColor(doc.type)}33`, color: getTypeColor(doc.type) }}
                                            />
                                            <Chip
                                                icon={<PersonIcon />}
                                                label={doc.author}
                                                size="small"
                                                sx={{ backgroundColor: 'rgba(99, 102, 241, 0.2)' }}
                                            />
                                        </Box>

                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <Rating value={doc.rating} precision={0.1} size="small" readOnly />
                                                <Typography variant="body2" color="text.secondary">
                                                    ({doc.rating.toFixed(1)})
                                                </Typography>
                                            </Box>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                <VisibilityIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                                                <Typography variant="body2" color="text.secondary">
                                                    {doc.views.toLocaleString()}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </CardContent>
                                </Card>
                            </Fade>
                        </Grid>
                    ))}
                </Grid>
            )}

            {!loading && documents.length === 0 && (
                <Box sx={{ textAlign: 'center', py: 8 }}>
                    <Typography variant="h6" color="text.secondary">
                        No documents found. Try adjusting your search.
                    </Typography>
                </Box>
            )}
        </Box>
    );
};

export default DocumentSearch;
