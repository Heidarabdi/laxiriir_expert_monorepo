import { useSyncExternalStore } from "react";
import { somali } from "./somali";

const key = "laxiriir-language";
let fallback = "en";
function read() {
	try {
		return localStorage.getItem(key) === "so" ? "so" : "en";
	} catch {
		return fallback;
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
export function useText() {
	const language = useLanguage();
	return (source: string) =>
		language === "so" && Object.hasOwn(somali, source)
			? somali[source]
			: source;
}
export function LanguageSwitch() {
	const language = useLanguage();
	return (
		<select
			aria-label="Language / Luqadda"
			className="bg-background h-10 max-w-28 cursor-pointer rounded-lg border px-2 text-sm font-medium"
			value={language}
			onChange={(e) => {
				fallback = e.target.value;
				try {
					localStorage.setItem(key, fallback);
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
