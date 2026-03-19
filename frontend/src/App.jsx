import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import VoterPortal from './pages/VoterPortal';
import AdminDashboard from './pages/AdminDashboard';
import BoothMap from './pages/BoothMap';
import VerifyQR from './pages/VerifyQR';

function App() {
    return (
        <Router>
            <Navbar />
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/voter" element={<VoterPortal />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/booths" element={<BoothMap />} />
                <Route path="/verify" element={<VerifyQR />} />
            </Routes>
        </Router>
    );
}

export default App;
