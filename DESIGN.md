# Code OS Design System

## Foundations

Use the shadcn/ui Neutral theme, Radix Nova primitives, Geist and Geist Mono. The source of truth for colors, radii and light and dark variants is `internal/dashboard/src/styles.css`. Load `shadcn/tailwind.css` for the Radix state and orientation variants. Keep `dark:` styles tied to the root theme class. Appearance in the sidebar selects Light, Dark or System. Dark is the default.

Use the inset sidebar with icon collapse, tooltips and a mobile sheet. Keep the hostname in its header. Use the standard Nova sizing and active states. Preserve the selected navigation item across filter changes.

## Components

Build interactive controls from shadcn/ui and Radix primitives. Preserve their keyboard behavior and accessible names while styling them through the tokens above. Keep the native Nova control heights on desktop. Touch targets have a 44px minimum on small or coarse-pointer screens. Preserve visible focus rings and use the shared overlay, menu and dialog styles.

Use tables or aligned rows for processes and Git state, cards only for meaningful grouping, badges only for statuses, and responsive horizontal scrolling when dense operational data cannot collapse safely.

Group screenshot evidence by its feature/run directory (`project` in the snapshot). Use one structural divider and count per feature, then keep the images in recency order inside that section.

Treat a Git repository as a project and every checkout returned by `git worktree list --porcelain` as a worktree. Show each worktree's branch, path, lifecycle status, and independent change count; aggregate project and overview totals from those worktrees.

Git colors are semantic: orange is modified, green added, red deleted, violet untracked or branch, coral conflict, and blue ahead or informational state. Zero values stay muted. Keep the text labels so color never carries meaning alone.

## Motion

Keep motion functional and short. Honor `prefers-reduced-motion`; the product must remain understandable with motion disabled.
