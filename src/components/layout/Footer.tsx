import React from 'react';
import { Box, Typography, Link, Container, Divider } from '@mui/material';
import { GitHub, Favorite } from '@mui/icons-material';

interface FooterProps {
  className?: string;
}

export const Footer: React.FC<FooterProps> = ({ className }) => {
  const currentYear = new Date().getFullYear();

  return (
    <Box
      component="footer"
      className={className}
      sx={{
        bgcolor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'divider',
        mt: 'auto',
        py: 2,
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Typography variant="body2" color="text.secondary">
            © {currentYear} My Diary App. Made with{' '}
            <Favorite
              sx={{ fontSize: 'inherit', color: 'error.main', mx: 0.5 }}
            />
            for journaling.
          </Typography>

          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <Link
              href="https://github.com/yourusername/diary-app"
              color="text.secondary"
              sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
            >
              <GitHub sx={{ fontSize: 'small' }} />
              GitHub
            </Link>

            <Divider orientation="vertical" flexItem />

            <Typography variant="body2" color="text.secondary">
              v1.0.0
            </Typography>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};
