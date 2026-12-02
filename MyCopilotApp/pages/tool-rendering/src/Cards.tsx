// ADDED: "Call useToolCallCards() once, in a component under CopilotKitProvider" (and useWeatherCard).
import { useToolCallCards } from "./ToolCallCard";
import { useWeatherCard } from "./WeatherCard";

export function Cards() {
  useToolCallCards();
  useWeatherCard();
  return null;
}
