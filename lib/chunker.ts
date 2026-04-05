import matter from "gray-matter";

export interface Chunk {
  id: string;
  text: string;
  metadata: {
    type: string;
    title: string;
    tags: string[];
    source: string;
    section: string;
  };
}

/**
 * Splits a markdown file into chunks by heading.
 * Each ## heading starts a new chunk. Content before the first heading
 * becomes a chunk too if non-empty.
 */
export function chunkMarkdown(filePath: string, raw: string): Chunk[] {
  const { data: frontmatter, content } = matter(raw);

  const type = (frontmatter.type as string) || "unknown";
  const title = (frontmatter.title as string) || filePath;
  const tags = (frontmatter.tags as string[]) || [];

  const sections = splitByHeadings(content);
  const chunks: Chunk[] = [];

  for (const section of sections) {
    const text = section.body.trim();
    if (!text) continue;

    const id = `${filePath}#${section.heading || "intro"}`
      .replace(/[^a-zA-Z0-9-_#]/g, "-")
      .toLowerCase();

    chunks.push({
      id,
      text: `${title}\n\n${section.heading ? `## ${section.heading}\n\n` : ""}${text}`,
      metadata: {
        type,
        title,
        tags,
        source: filePath,
        section: section.heading || "intro",
      },
    });
  }

  return chunks;
}

interface Section {
  heading: string;
  body: string;
}

function splitByHeadings(content: string): Section[] {
  const lines = content.split("\n");
  const sections: Section[] = [];
  let currentHeading = "";
  let currentBody: string[] = [];

  for (const line of lines) {
    const headingMatch = line.match(/^## (.+)/);
    if (headingMatch) {
      if (currentBody.length > 0 || currentHeading) {
        sections.push({
          heading: currentHeading,
          body: currentBody.join("\n"),
        });
      }
      currentHeading = headingMatch[1];
      currentBody = [];
    } else {
      currentBody.push(line);
    }
  }

  if (currentBody.length > 0 || currentHeading) {
    sections.push({
      heading: currentHeading,
      body: currentBody.join("\n"),
    });
  }

  return sections;
}
