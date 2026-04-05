import Link from "next/link";

interface ProjectCardProps {
  slug: string;
  title: string;
  description: string;
  tags: string[];
}

export function ProjectCard({ slug, title, description, tags }: ProjectCardProps) {
  return (
    <Link
      href={`/projects/${slug}`}
      className="group block rounded-lg border border-border p-5 transition-colors hover:bg-surface"
    >
      <h3 className="text-base font-medium text-foreground group-hover:text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 text-sm text-secondary leading-relaxed">{description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <span
            key={tag}
            className="text-xs text-tertiary bg-surface rounded px-1.5 py-0.5"
          >
            {tag}
          </span>
        ))}
      </div>
    </Link>
  );
}
