import React from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Toolbar,
  Box,
  Typography,
} from '@mui/material';
import {
  Home as HomeIcon,
  Add as AddIcon,
  Search as SearchIcon,
  Tag as TagIcon,
  Analytics as AnalyticsIcon,
  Settings as SettingsIcon,
  CalendarToday as CalendarIcon,
  Favorite as FavoriteIcon,
} from '@mui/icons-material';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: string) => void;
  currentRoute?: string;
}

const drawerWidth = 240;

interface NavItem {
  text: string;
  icon: React.ReactNode;
  route: string;
  divider?: boolean;
}

const navItems: NavItem[] = [
  { text: 'Home', icon: <HomeIcon />, route: '/' },
  { text: 'New Entry', icon: <AddIcon />, route: '/new' },
  { text: 'Search', icon: <SearchIcon />, route: '/search' },
  {
    text: 'Calendar',
    icon: <CalendarIcon />,
    route: '/calendar',
    divider: true,
  },
  { text: 'Tags', icon: <TagIcon />, route: '/tags' },
  { text: 'Favorites', icon: <FavoriteIcon />, route: '/favorites' },
  {
    text: 'Analytics',
    icon: <AnalyticsIcon />,
    route: '/analytics',
    divider: true,
  },
  { text: 'Settings', icon: <SettingsIcon />, route: '/settings' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  open,
  onClose,
  onNavigate,
  currentRoute = '/',
}) => {
  const handleNavigate = (route: string) => {
    onNavigate(route);
    onClose();
  };

  const drawerContent = (
    <Box sx={{ overflow: 'auto' }}>
      <Toolbar>
        <Typography variant="h6" noWrap>
          Navigation
        </Typography>
      </Toolbar>
      <Divider />
      <List>
        {navItems.map((item) => (
          <React.Fragment key={item.text}>
            <ListItem disablePadding>
              <ListItemButton
                selected={currentRoute === item.route}
                onClick={() => handleNavigate(item.route)}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.text} />
              </ListItemButton>
            </ListItem>
            {item.divider && <Divider />}
          </React.Fragment>
        ))}
      </List>
    </Box>
  );

  return (
    <Drawer
      variant="temporary"
      anchor="left"
      open={open}
      onClose={onClose}
      ModalProps={{
        keepMounted: true, // Better open performance on mobile.
      }}
      sx={{
        display: { xs: 'block', sm: 'none' },
        '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
      }}
    >
      {drawerContent}
    </Drawer>
  );
};
