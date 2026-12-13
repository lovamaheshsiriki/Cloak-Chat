import { Link, useNavigate } from "react-router-dom";

const Navbar = () => {
	const navigate = useNavigate();

	return (
		<nav className="navbar" aria-label="Main navigation">
			<Link className="navbar-brand" to="/" aria-label="CloakChat home">
				<span className="navbar-logo" aria-hidden="true">C</span>
				<span>CloakChat</span>
			</Link>

			<div className="navbar-actions">
				<button
					type="button"
					className="navbar-link"
					onClick={() => navigate("/about")}
				>
					About
				</button>
				<span className="navbar-anonymous">
					<span className="hero-badge-dot" aria-hidden="true" />
					Anonymous by default
				</span>
			</div>
		</nav>
	);
};

export default Navbar;
