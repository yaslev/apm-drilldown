# APM drilldown

Service page rebuilt from the "APM drilldown" Figma Make file. Standalone: React, TypeScript, Vite, no UI library.

    npm install
    npm run dev              # app: http://localhost:5199
    npm run storybook        # Storybook: http://localhost:6112
    npm run build-storybook  # static Storybook in storybook-static/

Personal project: its own repo and its own Storybook, not connected to any other repo or package.
Opens in dark mode; switch with the sun/moon button in the header, or Theme in the Storybook toolbar.

- `src/tokens.css`: colours, font, radii. Light and dark themes; values follow the live Coralogix `--c-*` tokens.
- `src/components`: reusable parts. Controls, tags, layout, data table, charts, health timeline, context map, flame graph.
- `src/sections`: one file per page section, built only from those parts.
- `src/stories`: one story file per group (Controls, Tags, Layout, Data, Charts, Health, Dependencies & profiling) plus Prototype (full page and each section).
