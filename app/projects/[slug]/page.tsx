import { notFound } from "next/navigation";
import Link from "next/link";
import { getProject, projects } from "@/lib/projects";

export async function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return { title: "Not Found" };
  return {
    title: project.title,
    description: project.description,
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProject(slug);

  if (!project) notFound();

  return (
    <div className="w-full max-w-2xl mx-auto px-6 py-16">
      <Link
        href="/"
        className="text-sm text-secondary hover:text-foreground transition-colors"
      >
        &larr; Back
      </Link>

      <h1 className="mt-8 text-2xl font-semibold tracking-tight text-foreground">
        {project.title}
      </h1>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {project.tags.map((tag) => (
          <span
            key={tag}
            className="text-xs text-tertiary bg-surface rounded px-1.5 py-0.5"
          >
            {tag}
          </span>
        ))}
      </div>

      <article className="mt-10 prose prose-neutral dark:prose-invert prose-sm max-w-none">
        {project.content.split("\n\n").map((block, i) => {
          if (block.startsWith("## ")) {
            return (
              <h2 key={i} className="text-lg font-semibold mt-8 mb-3 text-foreground">
                {block.replace("## ", "")}
              </h2>
            );
          }
          if (block.startsWith("- ")) {
            return (
              <ul key={i} className="list-disc pl-5 space-y-1 text-secondary">
                {block.split("\n").map((item, j) => (
                  <li key={j}>{item.replace("- ", "")}</li>
                ))}
              </ul>
            );
          }
          return (
            <p key={i} className="text-secondary leading-relaxed">
              {block}
            </p>
          );
        })}
      </article>
    </div>
  );
}
