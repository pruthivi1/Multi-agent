"""Read a streamed chat reply in the OpenAI format: text, reasoning and tool calls."""

import json
import re
from collections.abc import Iterator
from dataclasses import dataclass, field


@dataclass
class ToolCall:
    id: str
    name: str
    arguments: str  # JSON, as the model wrote it


@dataclass
class ChatReply:
    text: str
    tool_calls: list[ToolCall]
    model: str
    usage: dict | None = None
    finish_reason: str | None = None
    skipped: list[str] | None = field(default=None)


class HiddenBlocks:
    """Keeps <think> reasoning and written-out <tool_call> blocks from reaching the founder,
    even when a tag arrives in pieces."""

    TAGS = {"<think>": "</think>", "<tool_call>": "</tool_call>"}

    def __init__(self):
        self.buffer, self.opened, self.block = "", None, ""
        self.tool_blocks: list[str] = []

    def feed(self, text: str) -> str:
        """Add streamed text; return what can be shown now."""
        self.buffer += text
        shown = ""
        while True:
            tags = [self.TAGS[self.opened]] if self.opened else list(self.TAGS)
            found = min(((self.buffer.find(t), t) for t in tags if t in self.buffer), default=None)
            if found:
                at, tag = found
                if self.opened:
                    self.block += self.buffer[:at]
                    if self.opened == "<tool_call>":
                        self.tool_blocks.append(self.block)
                    self.opened, self.block = None, ""
                else:
                    shown += self.buffer[:at]
                    self.opened = tag
                self.buffer = self.buffer[at + len(tag):]
                continue
            # Hold back a tail that may be the start of a tag.
            keep = max((n for t in tags for n in range(1, len(t)) if self.buffer.endswith(t[:n])), default=0)
            ready, self.buffer = self.buffer[:len(self.buffer) - keep], self.buffer[len(self.buffer) - keep:]
            if self.opened:
                self.block += ready
            else:
                shown += ready
            return shown

    def flush(self) -> str:
        rest, self.buffer = ("" if self.opened else self.buffer), ""
        return rest


def written_tool_calls(blocks: list[str]) -> list[ToolCall]:
    """Some local servers pass tool calls through as text. Read the ones that are well formed."""
    calls = []
    for i, block in enumerate(blocks):
        match = re.search(r"\{.*\}", block, flags=re.DOTALL)
        try:
            data = json.loads(match.group(0)) if match else None
        except ValueError:
            data = None
        if isinstance(data, dict) and isinstance(data.get("name"), str):
            arguments = data.get("arguments", {})
            calls.append(ToolCall(f"written-{i}", data["name"],
                                  arguments if isinstance(arguments, str) else json.dumps(arguments)))
    return calls


def read_stream(lines: Iterator[str], model: str) -> Iterator[tuple[str, object]]:
    """Yield ("thinking", None) while the model reasons, ("text", piece) as the answer arrives,
    and finally ("reply", ChatReply)."""
    hidden, text, usage, finish = HiddenBlocks(), "", None, None
    calls: dict[int, dict] = {}
    for line in lines:
        if not line.startswith("data:"):
            continue
        data = line[5:].strip()
        if data == "[DONE]":
            break
        chunk = json.loads(data)
        if chunk.get("error"):
            raise ValueError(f"The server reported an error: {str(chunk['error'])[:200]}")
        usage = chunk.get("usage") or usage
        for choice in chunk.get("choices") or []:
            delta = choice.get("delta") or {}
            if delta.get("reasoning_content") or delta.get("reasoning"):
                yield "thinking", None
            if delta.get("content"):
                piece = hidden.feed(delta["content"])
                if hidden.opened == "<think>":
                    yield "thinking", None
                if not text:
                    piece = piece.lstrip()  # nothing but blank lines left over from reasoning
                if piece:
                    text += piece
                    yield "text", piece
            for part in delta.get("tool_calls") or []:
                call = calls.setdefault(part.get("index", len(calls)), {"id": "", "name": "", "arguments": ""})
                function = part.get("function") or {}
                call["id"] = part.get("id") or call["id"]
                call["name"] += function.get("name") or ""
                call["arguments"] += function.get("arguments") or ""
            finish = choice.get("finish_reason") or finish
    if rest := hidden.flush():
        text += rest
        yield "text", rest
    tool_calls = [ToolCall(c["id"] or f"call-{i}", c["name"], c["arguments"])
                  for i, c in sorted(calls.items()) if c["name"]]
    tool_calls = tool_calls or written_tool_calls(hidden.tool_blocks)
    if usage:
        usage = {k: v for k, v in (("input_tokens", usage.get("prompt_tokens")),
                                   ("output_tokens", usage.get("completion_tokens"))) if v is not None}
    yield "reply", ChatReply(text.strip(), tool_calls, model, usage or None, finish)
