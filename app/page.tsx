import { ProjectCard } from "./components/project-card";
import { Chat } from "./components/chat";
import { projects } from "@/lib/projects";

export default function Home() {
  return (
    <div className="w-full max-w-2xl mx-auto px-6">
      {/* Intro */}
      <section className="py-16">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Hi, I&apos;m a design engineer
        </h1>
        <p className="mt-3 text-secondary leading-relaxed">
          I design intuitive digital experiences. I believe great design starts
          with understanding people — their needs, frustrations, and goals.
        </p>
      </section>

      {/* Chat */}
      <section className="pb-16">
        <h2 className="text-sm font-medium text-tertiary uppercase tracking-wide mb-6">
          Ask me a question
        </h2>
        <Chat />
      </section>

      {/* Projects */}
      <section className="pb-32">
        <h2 className="text-sm font-medium text-tertiary uppercase tracking-wide mb-4">
          Projects
        </h2>
        <div className="flex flex-col gap-3">
          {projects.map((project) => (
            <ProjectCard
              key={project.slug}
              slug={project.slug}
              title={project.title}
              description={project.description}
              tags={project.tags}
            />
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 text-sm text-tertiary">
        <div className="flex gap-4">
          <a href="#" className="hover:text-foreground transition-colors">
            Twitter
          </a>
          <a href="#" className="hover:text-foreground transition-colors">
            LinkedIn
          </a>
          <a href="#" className="hover:text-foreground transition-colors">
            Email
          </a>
        </div>
      </footer>
    </div>
  );
}
