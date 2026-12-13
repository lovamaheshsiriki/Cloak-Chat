const Loader = ({ label = "Loading", size = "medium" }) => (
	<span className={`ui-loader ui-loader-${size}`} role="status">
		<span className="ui-loader-spinner" aria-hidden="true" />
		{label && <span className="ui-loader-label">{label}</span>}
	</span>
);

export default Loader;
