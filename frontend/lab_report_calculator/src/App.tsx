import { CssVarsProvider } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import TableCalculator from './TableCalculator';

function App() {
  return (
    <CssVarsProvider>
      <CssBaseline />
      <Box sx={{ 
        minHeight: '100vh', 
        width: "100vw",
        bgcolor: 'background.body',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        py: 4,
      }}>
        <Box sx={{ maxWidth: '1200px', width: '100%', px: 3 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography level="h1" sx={{ mb: 2 }}>
              Lab Report Calculator
            </Typography>
            <Typography level="body-lg" sx={{ color: 'text.secondary' }}>
              Paste your table data to calculate mean values and uncertainties
            </Typography>
          </Box>

          <TableCalculator />
        </Box>
      </Box>
    </CssVarsProvider>
  )
}

export default App
