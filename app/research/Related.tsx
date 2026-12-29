import { conceptNames } from "./knowledge/names";

export function Related({ ids }: { ids: readonly string[] }) {
  return (
    <p className="related">
      <span>相关概念</span>
      {ids.map((id) => (
        <a key={id} href={"#k-" + id}>
          {conceptNames[id as keyof typeof conceptNames]}
        </a>
      ))}
    </p>
  );
}
