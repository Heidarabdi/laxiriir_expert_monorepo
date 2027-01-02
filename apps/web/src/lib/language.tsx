import { ChevronDown, Globe } from "lucide-react";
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
		<div className="text-foreground/85 hover:bg-muted focus-within:ring-ring relative inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-medium transition-colors focus-within:ring-2 sm:px-3">
			<Globe aria-hidden="true" className="size-4" />
			<span aria-hidden="true" className="hidden sm:inline">
				{language === "so" ? "Soomaali" : "English"}
			</span>
			<span aria-hidden="true" className="text-xs uppercase sm:hidden">
				{language}
			</span>
			<ChevronDown
				aria-hidden="true"
				className="text-muted-foreground hidden size-3.5 sm:block"
			/>
			<select
				aria-label="Language / Luqadda"
				className="absolute inset-0 size-full cursor-pointer opacity-0"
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
		</div>
	);
}
