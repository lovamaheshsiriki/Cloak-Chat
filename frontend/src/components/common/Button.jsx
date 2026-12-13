const Button = ({
	children,
	variant = "primary",
	disabled = false,
	loading = false,
	type = "button",
	className = "",
	...props
}) => (
	<button
		{...props}
		type={type}
		disabled={disabled || loading}
		className={`ui-button ui-button-${variant} ${className}`.trim()}
	>
		{loading && <span className="ui-button-spinner" aria-hidden="true" />}
		{children}
	</button>
);

export default Button;
