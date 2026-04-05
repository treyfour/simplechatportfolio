export interface Project {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  content: string;
}

export const projects: Project[] = [
  {
    slug: "streamline-onboarding",
    title: "Redesigning the Onboarding Flow for Streamline",
    description:
      "Reduced onboarding from 8 steps to 3, increasing completion rate from 40% to 78% and cutting time to first value from 4 minutes to 45 seconds.",
    tags: ["mobile", "saas", "onboarding", "user-research"],
    content: `## The Problem

Streamline, a project management SaaS tool, was losing 60% of new users during onboarding. The existing flow asked for too much information upfront and didn't show value quickly enough.

## My Process

I started with user interviews — talked to 12 people who had signed up but dropped off. The pattern was clear: they didn't understand why they needed to set up a team before seeing the product.

I mapped out the existing flow (8 steps!) and redesigned it around a "value first" approach: let users see and interact with the product immediately, then prompt for setup details in context.

## The Design

- Reduced onboarding from 8 steps to 3
- Added a sample project so users could explore immediately
- Moved team setup to a contextual prompt (triggered when they first try to share)
- Designed progressive disclosure — only ask for info when it's needed

## Outcome

- Onboarding completion rate increased from 40% to 78%
- Time to first value dropped from 4 minutes to 45 seconds
- 30-day retention improved by 22%`,
  },
  {
    slug: "healthy-plate-design-system",
    title: "Design System for Healthy Plate",
    description:
      "Built a comprehensive design system that reduced design-to-dev handoff time by 40% and improved UI consistency from 62% to 94%.",
    tags: ["design-system", "components", "accessibility", "food-tech"],
    content: `## The Problem

Healthy Plate, a meal planning app, had grown organically with inconsistent UI across their web and mobile platforms. Three designers were creating components independently, leading to 47 different button styles and no shared language for the team.

## My Process

I audited the entire existing product — screenshots of every screen, cataloging every component variation. Then I worked with the engineering team to understand their technical constraints and component architecture.

## The Design

- Built a foundational token system (colors, spacing, typography) that worked across web and mobile
- Created a component library of 32 core components with clear usage guidelines
- Documented accessibility requirements for each component (WCAG AA minimum)
- Set up a contribution model so other designers could propose additions

## Outcome

- Design-to-dev handoff time reduced by 40%
- UI consistency score (measured via visual regression testing) went from 62% to 94%
- New feature design time decreased — designers could compose from existing components instead of starting from scratch`,
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
