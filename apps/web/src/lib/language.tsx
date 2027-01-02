import { useSyncExternalStore } from "react";
import { somali } from "./somali";

const key = "laxiriir-language";
let fallback = "en";
let preference: string | undefined;
export function applyDefaultLanguage(language: "so" | "en") {
	if (fallback === language) return;
	fallback = language;
	window.dispatchEvent(new Event(key));
}
function read() {
	try {
		const saved = localStorage.getItem(key);
		return saved === "so" || saved === "en" ? saved : fallback;
	} catch {
		return preference ?? fallback;
	}
}
function subscribe(listener: () => void) {
	window.addEventListener("storage", listener);
	window.addEventListener(key, listener);
	return () => {
		window.removeEventListener("storage", listener);
		window.removeEventListener(key, listener);
	};
}
export function useLanguage() {
	return useSyncExternalStore(subscribe, read, () => "en");
}
const original = (s: string) => s;
const translated = (s: string) => (Object.hasOwn(somali, s) ? somali[s] : s);
export function useText() {
	return useLanguage() === "so" ? translated : original;
}
export function LanguageSwitch() {
	const language = useLanguage();
	return (
		<select
			aria-label="Language / Luqadda"
			className="bg-background h-10 max-w-28 cursor-pointer rounded-lg border px-2 text-sm font-medium"
			value={language}
			onChange={(e) => {
				preference = e.target.value;
				try {
					localStorage.setItem(key, preference);
				} catch {
					/* Private browsing may disable persistence. */
				}
				window.dispatchEvent(new Event(key));
			}}
		>
			<option value="en" lang="en">
				English
			</option>
			<option value="so" lang="so">
				Soomaali
			</option>
		</select>
	);
}
