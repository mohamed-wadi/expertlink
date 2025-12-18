import React from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import {
  Box,
  Drawer,
  Toolbar,
  List,
  Typography,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import DescriptionIcon from '@mui/icons-material/Description';
import BubbleChartIcon from '@mui/icons-material/BubbleChart';
import SchoolIcon from '@mui/icons-material/School';
import DashboardIcon from '@mui/icons-material/Dashboard';
import theme from './theme/theme';
import ExpertSearch from './pages/ExpertSearch';
import DocumentSearch from './pages/DocumentSearch';
import GraphVisualization from './pages/GraphVisualization';
import LearningPath from './pages/LearningPath';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import LoginIcon from '@mui/icons-material/Login';
import LogoutIcon from '@mui/icons-material/Logout';
import { authService } from './services/api';

const drawerWidth = 280;

const menuItems = [
  { text: 'Expert Search', icon: <SearchIcon />, path: '/' },
  { text: 'Document Search', icon: <DescriptionIcon />, path: '/documents' },
  { text: 'Graph Explorer', icon: <BubbleChartIcon />, path: '/graph' },
  { text: 'Learning Paths', icon: <SchoolIcon />, path: '/learning' },
  { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
];

const Navigation: React.FC = () => {
  const location = useLocation();

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
          borderRight: '1px solid rgba(255, 255, 255, 0.1)',
        },
      }}
    >
      <Toolbar
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 3,
          py: 3,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <BubbleChartIcon
            sx={{
              fontSize: 36,
              background: 'linear-gradient(135deg, #6366f1 0%, #f472b6 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          />
          <Typography
            variant="h5"
            noWrap
            sx={{
              fontWeight: 700,
              background: 'linear-gradient(135deg, #6366f1 0%, #f472b6 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            ExpertLink
          </Typography>
        </Box>
      </Toolbar>

      <Box sx={{ px: 2 }}>
        <Typography variant="caption" color="text.secondary" sx={{ px: 2 }}>
          NAVIGATION
        </Typography>
      </Box>

      <List sx={{ px: 2 }}>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={Link}
                to={item.path}
                sx={{
                  borderRadius: 2,
                  transition: 'all 0.2s ease',
                  backgroundColor: isActive ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                  '&:hover': {
                    backgroundColor: isActive ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 40,
                    color: isActive ? '#6366f1' : 'text.secondary',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.text}
                  primaryTypographyProps={{
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? 'white' : 'text.secondary',
                  }}
                />
                {isActive && (
                  <Box
                    sx={{
                      width: 4,
                      height: 24,
                      borderRadius: 2,
                      background: 'linear-gradient(180deg, #6366f1 0%, #f472b6 100%)',
                    }}
                  />
                )}
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Box sx={{ flexGrow: 1 }} />

      <Box sx={{ px: 2, pb: 4 }}>
        <Typography variant="caption" color="text.secondary" sx={{ px: 2, mb: 1, display: 'block' }}>
          ADMIN
        </Typography>
        {authService.isAuthenticated() ? (
          <ListItem disablePadding>
            <ListItemButton
              onClick={() => {
                authService.logout();
                window.location.reload();
              }}
              sx={{
                borderRadius: 2,
                color: '#ef4444',
                '&:hover': {
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: '#ef4444' }}>
                <LogoutIcon />
              </ListItemIcon>
              <ListItemText
                primary="Logout"
                secondary={`Logged as ${localStorage.getItem('username')}`}
                secondaryTypographyProps={{ color: 'rgba(255,255,255,0.5)', variant: 'caption' }}
              />
            </ListItemButton>
          </ListItem>
        ) : (
          <ListItem disablePadding>
            <ListItemButton
              component={Link}
              to="/login"
              sx={{
                borderRadius: 2,
                transition: 'all 0.2s ease',
                backgroundColor: location.pathname === '/login' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: location.pathname === '/login' ? '#6366f1' : 'text.secondary' }}>
                <LoginIcon />
              </ListItemIcon>
              <ListItemText primary="Admin Login" />
            </ListItemButton>
          </ListItem>
        )}
      </Box>
    </Drawer>
  );
};

const App: React.FC = () => {

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Box sx={{ display: 'flex', minHeight: '100vh' }}>
          <Navigation />
          <Box
            component="main"
            sx={{
              flexGrow: 1,
              minHeight: '100vh',
              background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
              overflow: 'auto',
            }}
          >
            <Routes>
              <Route path="/" element={<ExpertSearch />} />
              <Route path="/documents" element={<DocumentSearch />} />
              <Route path="/graph" element={<GraphVisualization />} />
              <Route path="/learning" element={<LearningPath />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/login" element={<Login />} />
            </Routes>
          </Box>
        </Box>
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
