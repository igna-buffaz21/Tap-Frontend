// The current account response has no business timezone/currency settings.
// Keep these explicit rather than deriving the business timezone from the browser.
export const ANALYTICS_TIME_ZONE = import.meta.env?.VITE_BUSINESS_TIME_ZONE || "America/Argentina/Cordoba";
export const ANALYTICS_CURRENCY = "ARS";
