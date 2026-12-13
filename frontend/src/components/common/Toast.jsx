import { useEffect } from "react";

const Toast = ({ message, onDismiss, duration = 5000 }) => {
	useEffect(() => {
		if (!message || !onDismiss || duration <= 0) {
			return undefined;
		}

		const timeout = window.setTimeout(onDismiss, duration);
		return () => window.clearTimeout(timeout);
	}, [message, onDismiss, duration]);

	if (!message) {
		return null;
	}

	return (
		<div className="toast" role="alert">
			<span>{message}</span>
			<button
				type="button"
				onClick={onDismiss}
				aria-label="Dismiss notification"
			>
				×
			</button>
		</div>
	);
};

export default Toast;
