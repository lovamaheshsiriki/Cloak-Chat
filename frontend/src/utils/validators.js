export const normalizeRoomCode = (value) =>
	String(value || "")
		.toUpperCase()
		.replace(/[^A-Z0-9]/g, "")
		.slice(0, 6);

export const isValidRoomCode = (value) =>
	/^[A-Z0-9]{6}$/.test(String(value || ""));
