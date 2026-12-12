# 2.12 Exercise: fix the component card

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

Each component in the catalogue has a card like the one below.

This card for the Git keeper has **four mistakes**. Find them and fix them.

Use only what this chapter says.

```yaml
component: git-keeper
responsibility: Pushes finished Steps to GitHub, and fetches GitHub into the mirrors
lives: a work container, one per Milestone
trust: untrusted
owns:
  - the product mirrors
  - HQ's GitHub tokens, stored on the SD card
talks_to:
  - HQ: through the drop folder (bundles in)
  - GitHub: fetch and push
  - containers: mounts each container's workspace to read its commits
```

<details>
<summary>Show the answer</summary>

```yaml
component: git-keeper
responsibility: Pushes finished Steps to GitHub, and fetches GitHub into the mirrors
lives: its own long-running container on the Pi, from its own image   # 1. not a work container
trust: trusted                                                         # 2. it holds the tokens
owns:
  - the product mirrors
  - HQ's GitHub tokens, as files in memory, never on the card          # 3. never on the SD card
talks_to:
  - HQ: through the drop folder (bundles in)
  - GitHub: fetch and push
  - containers: none directly; they read its mirror, mounted read-only # 4. it never mounts a workspace (D47)
```

</details>
