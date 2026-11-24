import { Argument, type Command } from "commander";
import { SHELLS } from "../choices";
import type { Run } from "./run";

/** Registers `quiz shell-init`; an action loads its command's module only when it runs. */
export function register(program: Command, run: Run): void {
  const { outcome, io } = run;
  program
    .command("shell-init")
    .description("print the script that makes Tab complete quiz and fullmark in a shell")
    .addArgument(new Argument("<shell>", "the shell the script is for").choices(SHELLS))
    .addHelpText(
      "after",
      [
        "",
        "Prints the script; nothing is changed, and fullmark never edits a profile. With one line in your shell's",
        "start-up file, Tab completes subcommands, flags, their values, the library's quizzes and your templates.",
        "",
        "The line for each shell:",
        "  PowerShell ($PROFILE)              quiz shell-init powershell | Out-String | Invoke-Expression",
        '  bash, Git Bash (~/.bashrc)         eval "$(quiz shell-init bash)"',
        '  zsh (~/.zshrc, after compinit)     eval "$(quiz shell-init zsh)"',
        "  fish (~/.config/fish/config.fish)  quiz shell-init fish | source",
        "",
      ].join("\n"),
    )
    .action(async (shell: (typeof SHELLS)[number]) => {
      outcome.exit = (await import("../shell-init")).runShellInit(shell, io);
    });
}
