export function deviceError(error: unknown, video: boolean) {
	if (error instanceof DOMException && error.name === "NotFoundError")
		return video
			? "Camera or microphone not found. Check your devices or use chat."
			: "Microphone not found. Check your device or use chat.";
	return "Device access failed. Check browser permissions, or join with chat only.";
}
