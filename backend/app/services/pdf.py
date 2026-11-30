"""Turn a proposal into a PDF. Handles the Markdown the editor offers: headings, lists and **bold**."""

import os
import re
from datetime import date
from pathlib import Path

from fpdf import FPDF

from app.services.proposal_checks import rupees

# (folder, regular, bold, italic, bold italic). A system font is needed for the rupee sign.
FONTS = [
    (Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts", "arial.ttf", "arialbd.ttf", "ariali.ttf", "arialbi.ttf"),
    (Path("/usr/share/fonts/truetype/dejavu"), "DejaVuSans.ttf", "DejaVuSans-Bold.ttf", "DejaVuSans-Oblique.ttf",
     "DejaVuSans-BoldOblique.ttf"),
    (Path("/System/Library/Fonts/Supplemental"), "Arial.ttf", "Arial Bold.ttf", "Arial Italic.ttf",
     "Arial Bold Italic.ttf"),
]
INK, MUTED, ACCENT, ALERT = (15, 23, 42), (100, 116, 139), (79, 70, 229), (185, 28, 28)


class _ProposalPdf(FPDF):
    def __init__(self, draft: bool):
        super().__init__(format="A4")
        self.draft = draft
        self.family = "helvetica"
        for folder, *files in FONTS:
            if all((folder / f).exists() for f in files):
                for style, name in zip(("", "B", "I", "BI"), files):
                    self.add_font("doc", style, folder / name)
                self.family = "doc"
                break
        self.set_margins(20, 18, 20)
        self.set_auto_page_break(True, margin=20)

    def clean(self, text: str) -> str:
        # In fpdf2's markdown "--" underlines and "__" italicises, which ordinary text doesn't mean.
        text = text.replace("--", "–").replace("__", "_")
        if self.family == "helvetica":  # the built-in font only covers Latin-1
            for old, new in (("₹", "INR "), ("–", "-"), ("—", "-"), ("’", "'"), ("‘", "'"), ("“", '"'),
                             ("”", '"'), ("•", "-"), ("…", "...")):
                text = text.replace(old, new)
            text = text.encode("latin-1", "replace").decode("latin-1")
        return text

    def line_of(self, text: str, size: float = 10.5, style: str = "", color=INK, height: float = 5.6,
                markdown: bool = False) -> None:
        self.set_font(self.family, style, size)
        self.set_text_color(*color)
        self.multi_cell(0, height, self.clean(text), markdown=markdown, align="L", new_x="LMARGIN", new_y="NEXT")

    def header(self):
        if self.draft:
            self.line_of("DRAFT – NOT APPROVED. Do not send.", 10, "B", ALERT)
            self.ln(2)

    def footer(self):
        self.set_y(-14)
        self.set_font(self.family, "", 8.5)
        self.set_text_color(*MUTED)
        self.cell(0, 5, f"Page {self.page_no()} of {{nb}}", align="R")

    def body(self, markdown: str) -> None:
        paragraph: list[str] = []

        def flush():
            if paragraph:
                self.line_of(" ".join(paragraph), markdown=True)
                self.ln(2)
                paragraph.clear()

        for raw in markdown.splitlines():
            line = raw.strip()
            heading = re.match(r"(#{1,6})\s+(.*)", line)
            item = re.match(r"(?:([-*•])|(\d+)[.)])\s+(.*)", line)
            if heading:
                flush()
                level = len(heading[1])
                if self.will_page_break(22):  # don't leave a heading alone at the foot of a page
                    self.add_page()
                self.ln(2)
                self.line_of(heading[2].strip("# "), 14 if level <= 2 else 11.5, "B", ACCENT, 7)
                self.ln(1)
            elif item:
                flush()
                self.set_font(self.family, "", 10.5)
                self.set_text_color(*INK)
                self.set_x(self.l_margin + 2)
                label = f"{item[2]}." if item[2] else "•"
                self.cell(8 if item[2] else 6, 5.6, self.clean(label))
                self.multi_cell(0, 5.6, self.clean(item[3]), markdown=True, align="L", new_x="LMARGIN", new_y="NEXT")
                self.ln(0.6)
            elif not line:
                flush()
            else:
                paragraph.append(line)
        flush()


def render_proposal(*, seller: str, client: str, contact: str | None, title: str, version: int,
                    content_md: str, amount_inr: int | None, draft: bool, on: date | None = None) -> bytes:
    pdf = _ProposalPdf(draft)
    pdf.set_title(pdf.clean(title))
    pdf.set_author(pdf.clean(seller))
    pdf.add_page()
    pdf.line_of(seller, 11, "B", ACCENT)
    pdf.ln(3)
    pdf.line_of(title, 20, "B", INK, 9)
    pdf.ln(2)
    to = f"Prepared for {client}" + (f", attention {contact}" if contact else "")
    pdf.line_of(to, 10, "", MUTED)
    pdf.line_of(f"{(on or date.today()):%d %B %Y} · Version {version}", 10, "", MUTED)
    pdf.ln(3)
    pdf.set_draw_color(203, 213, 225)
    pdf.line(pdf.l_margin, pdf.get_y(), pdf.w - pdf.r_margin, pdf.get_y())
    pdf.ln(3)
    pdf.body(content_md)

    if pdf.will_page_break(24):
        pdf.add_page()
    pdf.ln(2)
    pdf.line_of("Investment", 14, "B", ACCENT, 7)
    pdf.ln(1)
    pdf.line_of(rupees(amount_inr) if amount_inr is not None else "To be confirmed", 13, "B")
    return bytes(pdf.output())
