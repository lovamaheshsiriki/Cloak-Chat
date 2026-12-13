import { useEffect, useRef } from "react";

const Modal = ({
	open,
	title,
	children,
	onClose,
	actions,
}) => {
	const closeButtonRef = useRef(null);

	useEffect(() => {
		if (!open) {
			return undefined;
		}

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		closeButtonRef.current?.focus();

		const handleKeyDown = (event) => {
			if (event.key === "Escape") {
				onClose?.();
			}
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => {
			document.body.style.overflow = previousOverflow;
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [open, onClose]);

	if (!open) {
		return null;
	}

	return (
		<div
			className="modal-backdrop"
			onMouseDown={(event) => {
				if (event.target === event.currentTarget) {
					onClose?.();
				}
			}}
		>
			<section
				className="modal-dialog"
				role="dialog"
				aria-modal="true"
				aria-labelledby="modal-title"
			>
				<header className="modal-header">
					<h2 id="modal-title">{title}</h2>
					<button
						ref={closeButtonRef}
						type="button"
						onClick={onClose}
						aria-label="Close dialog"
					>
						×
					</button>
				</header>
				<div className="modal-content">{children}</div>
				{actions && <footer className="modal-actions">{actions}</footer>}
			</section>
		</div>
	);
};

export default Modal;
