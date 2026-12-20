// Drives the extension with a fake pi whose exec stands in for the rex CLI.
import assert from "node:assert/strict";
import { test } from "node:test";

import rexPi from "../src/index.ts";

type Call = string[];

function fakePi(exitCode: number | undefined, output = "line 1\nline 2\nBUILD DONE\n") {
	const calls: Call[] = [];
	const tools: Record<string, any> = {};
	const commands: Record<string, any> = {};
	const pi = {
		registerTool: (tool: any) => (tools[tool.name] = tool),
		registerCommand: (name: string, command: any) => (commands[name] = command),
		exec: async (cmd: string, args: string[]) => {
			assert.equal(cmd, "rex");
			calls.push(args);
			const out = (stdout: string) => ({ code: 0, stdout, stderr: "", killed: false });
			switch (args[0]) {
				case "run":
					return out(JSON.stringify({ block_ids: ["blk-1"] }));
				case "block":
					return args[1] === "call"
						? out(JSON.stringify(exitCode === undefined ? {} : { last_exit: { exit_code: exitCode } }))
						: out("");
				case "capture":
					return out(output);
				default:
					throw new Error(`unexpected rex ${args.join(" ")}`);
			}
		},
	};
	process.env.REX_BLOCK = "pi-pane";
	rexPi(pi as any);
	return { calls, tools, commands };
}

const ctx = { cwd: "/work", hasUI: false };
const run = (tools: Record<string, any>, params: object) =>
	tools.rex_run.execute("call-1", params, undefined, undefined, ctx);

test("registers nothing outside Rex", () => {
	delete process.env.REX_BLOCK;
	const registered: string[] = [];
	rexPi({ registerTool: () => registered.push("tool"), registerCommand: () => registered.push("cmd") } as any);
	assert.deepEqual(registered, []);
});

test("runs the command below pi's pane and closes it on success", async () => {
	const { calls, tools } = fakePi(0);
	const result = await run(tools, { command: "./mvnw clean verify", cwd: "svc", tail_lines: 2 });

	const [create] = calls;
	assert.deepEqual(create.slice(0, 2), ["run", "--split=below"]);
	assert.equal(create[create.indexOf("-b") + 1], "pi-pane");
	assert.equal(create[create.indexOf("--label") + 1], "mvnw-pi");
	assert.equal(create[create.indexOf("-c") + 1], "/work/svc");
	assert.equal(create.at(-1), "./mvnw clean verify");

	assert.equal(result.isError, false);
	assert.equal(result.details.exitCode, 0);
	assert.match(result.content[0].text, /^exit 0 in .*pane closed/);
	assert.match(result.content[0].text, /line 2\nBUILD DONE$/);
	assert.doesNotMatch(result.content[0].text, /line 1/);
	assert.ok(calls.some((c) => c[0] === "block" && c[1] === "close" && c[2] === "blk-1"));
});

test("leaves a failed pane open and reports the error", async () => {
	const { calls, tools } = fakePi(2);
	const result = await run(tools, { command: "npm test" });
	assert.equal(result.isError, true);
	assert.equal(result.details.exitCode, 2);
	assert.match(result.content[0].text, /^exit 2 .*pane blk-1 left open/);
	assert.ok(!calls.some((c) => c[1] === "close"));
});

test("wait=false returns at once, and /rex-close closes the pane", async () => {
	const { calls, tools, commands } = fakePi(undefined);
	const result = await run(tools, { command: "npm run dev", wait: false });
	assert.equal(result.details.state, "detached");
	assert.match(result.content[0].text, /rex capture -b blk-1/);
	assert.equal(calls.length, 1);

	const notes: string[] = [];
	await commands["rex-close"].handler("", { ui: { notify: (text: string) => notes.push(text) } });
	assert.ok(calls.some((c) => c[1] === "close" && c[2] === "blk-1"));
	assert.deepEqual(notes, ["Closed 1 Rex pane(s)"]);
});

test("ready returns once a startup line appears and leaves the server running", async () => {
	const { calls, tools } = fakePi(undefined, "booting\nStarted App in 3.2 seconds\n");
	const result = await run(tools, { command: "./mvnw spring-boot:run", ready: "Started .* in" });
	assert.equal(result.details.state, "ready");
	assert.match(result.content[0].text, /^ready after .*still running in Rex pane blk-1/);
	assert.match(result.content[0].text, /Started App in 3.2 seconds$/);
	assert.ok(!calls.some((c) => c[1] === "close"));
});

test("a bad ready regex fails before any pane opens", async () => {
	const { calls, tools } = fakePi(0);
	await assert.rejects(run(tools, { command: "npm run dev", ready: "(" }), SyntaxError);
	assert.equal(calls.length, 0);
});

test("kill_on_timeout stops the command and closes its pane", async () => {
	const { calls, tools } = fakePi(undefined, "still running\n");
	const result = await run(tools, { command: "npm test", timeout_seconds: 0, kill_on_timeout: true });
	assert.equal(result.details.state, "timeout");
	assert.equal(result.isError, true);
	assert.match(result.content[0].text, /^Timed out .*stopped the command and closed its pane/);
	assert.ok(calls.some((c) => c[1] === "close" && c[2] === "blk-1"));
});

test("a timeout without kill_on_timeout leaves the command running", async () => {
	const { calls, tools } = fakePi(undefined);
	const result = await run(tools, { command: "npm test", timeout_seconds: 0 });
	assert.equal(result.details.state, "timeout");
	assert.match(result.content[0].text, /still running in Rex pane blk-1/);
	assert.ok(!calls.some((c) => c[1] === "close"));
});
