import { useT } from "../i18n/I18nContext.jsx";

export default function ProgressoVisual({ position, duration, completed = false }) {
  const t = useT();
  if (!completed && !(position >= 0 && position != null && duration > 0)) return null;
  const value = completed ? 100 : Math.min(100, Math.round((position / duration) * 100));
  return (
    <progress
      className="progresso-visual"
      value={value}
      max={100}
      aria-label={completed ? t("Episódio visto") : t("Progresso de reprodução")}
    />
  );
}
