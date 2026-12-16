export function SectionHeader(props: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      {props.eyebrow ? (
        <div className="sectionEyebrow">{props.eyebrow}</div>
      ) : null}
      <h2 className="max-w-3xl text-[clamp(1.55rem,2.8vw,2.05rem)] font-semibold leading-[1.2] tracking-[-0.025em]">
        {props.title}
      </h2>
      {props.description ? (
        <p className="sectionLead mt-1">{props.description}</p>
      ) : null}
    </div>
  );
}
