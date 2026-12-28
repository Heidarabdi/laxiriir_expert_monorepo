const months = [
	"Janaayo",
	"Febraayo",
	"Maarso",
	"Abriil",
	"Maajo",
	"Juun",
	"Luulyo",
	"Agoosto",
	"Sebteembar",
	"Oktoobar",
	"Nofeembar",
	"Diseembar",
];
const weekdays = [
	"Axad",
	"Isniin",
	"Talaado",
	"Arbaco",
	"Khamiis",
	"Jimce",
	"Sabti",
];
// Some browsers omit Somali locale data. Keep timezone conversion in Intl.
export function dashboardDate(
	value: Date | string,
	language: string,
	options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
) {
	const date = new Date(value);
	if (!Number.isFinite(+date)) return "—";
	if (language !== "so")
		return new Intl.DateTimeFormat(
			options.timeZone === "UTC" ? "en" : undefined,
			options,
		).format(date);
	const utc = options.timeZone === "UTC";
	const day = weekdays[utc ? date.getUTCDay() : date.getDay()];
	const month = months[utc ? date.getUTCMonth() : date.getMonth()];
	return new Intl.DateTimeFormat("en-GB", options)
		.formatToParts(date)
		.map(({ type, value }) => {
			if (type === "weekday")
				return options.weekday === "short" ? day.slice(0, 3) : day;
			if (type === "month")
				return options.month === "short" || options.dateStyle === "medium"
					? month.slice(0, 3)
					: month;
			return value;
		})
		.join("");
}
