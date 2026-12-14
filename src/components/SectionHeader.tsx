export function SectionHeader(props: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="contentGrid flex flex-col gap-3">
      {props.eyebrow ? (
        <div className="sectionEyebrow">{props.eyebrow}</div>
      ) : null}
      <h2 className="max-w-3xl text-[clamp(1.75rem,3.6vw,2.5rem)] font-semibold leading-[1.15] tracking-tight">
        {props.title}
      </h2>
      {props.description ? (
        <p className="sectionLead mt-1">{props.description}</p>
      ) : null}
    </div>
  );
}
