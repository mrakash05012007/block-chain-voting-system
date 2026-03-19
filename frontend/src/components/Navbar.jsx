import { NavLink } from 'react-router-dom';

function Navbar() {
    return (
        <nav className="navbar">
            <div className="navbar-inner">
                <NavLink to="/" className="navbar-brand">
                    <span className="icon">🗳️</span>
                    <span>VoteChain AI</span>
                </NavLink>
                <ul className="nav-links">
                    <li><NavLink to="/" className={({ isActive }) => isActive ? 'active' : ''}>Home</NavLink></li>
                    <li><NavLink to="/voter" className={({ isActive }) => isActive ? 'active' : ''}>Voter Portal</NavLink></li>
                    <li><NavLink to="/booths" className={({ isActive }) => isActive ? 'active' : ''}>Booth Map</NavLink></li>
                    <li><NavLink to="/admin" className={({ isActive }) => isActive ? 'active' : ''}>Admin</NavLink></li>
                    <li><NavLink to="/verify" className={({ isActive }) => isActive ? 'active' : ''}>Verify</NavLink></li>
                </ul>
            </div>
        </nav>
    );
}

export default Navbar;
