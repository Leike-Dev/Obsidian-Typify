/**
 * SwatchStrip — V3 color strip (touch-friendly)
 * Obsidian plugin component — no external dependencies
 */
import { ButtonComponent, ColorComponent, setIcon, Notice } from "obsidian";
import { t } from '../lang/helpers';

export interface SwatchStripOptions {
  colors: string[];
  maxColors?: number;
  onChange?: (colors: string[]) => void;
}

export class SwatchStrip {
  private container: HTMLElement;
  private colors: string[];
  private maxColors: number;
  private selectedIndex: number | null = null;
  private options: SwatchStripOptions;

  // Reused elements
  private stripEl!: HTMLElement;
  private panelEl!: HTMLElement;
  private panelHex!: HTMLElement;
  private panelColor!: ColorComponent;

  constructor(container: HTMLElement, options: SwatchStripOptions) {
    this.container = container;
    this.colors = [...options.colors];
    this.maxColors = options.maxColors ?? 10;
    this.options = options;
    this.render();
  }

  // ─── Main Render ────────────────────────────────────────────────────

  private render() {
    this.container.empty();
    this.container.addClass("typify-swatch-strip-container");

    this.stripEl = this.container.createDiv({ cls: "typify-swatch-strip" });

    this.panelEl = this.container.createDiv({ cls: "typify-swatch-panel" });
    this.buildPanel();

    this.renderSegments();
    this.updatePanel();
  }

  // ─── Segments Strip ──────────────────────────────────────────────────

  private renderSegments() {
    this.stripEl.empty();

    this.colors.forEach((hex, i) => {
      const seg = new ButtonComponent(this.stripEl).onClick(event => {
        this.select(i);
        if (event.detail === 0) this.stripEl.querySelectorAll<HTMLButtonElement>('.typify-swatch-seg')[i]?.focus();
      }).buttonEl;
      seg.addClass('typify-swatch-seg');
      seg.setAttribute('aria-label', hex);
      seg.setAttribute('aria-pressed', String(i === this.selectedIndex));
      seg.style.backgroundColor = hex;
      if (i === this.selectedIndex) seg.addClass("is-active");

      // Selection tick
      const tick = seg.createDiv({ cls: "typify-swatch-tick" });
      setIcon(tick, "circle-check");

    });

    // Add button
    if (this.colors.length < this.maxColors) {
      const addWrapper = this.stripEl.createDiv({ cls: "typify-swatch-add" });
      const addBtn = new ButtonComponent(addWrapper).setIcon('plus').setTooltip(t('palette_add_color_aria'));
      addBtn.buttonEl.addClass('clickable-icon');
      addBtn.buttonEl.setAttribute("aria-label", t('palette_add_color_aria'));
      
      // Keep the native picker next to its button for correct popup positioning.
      const hiddenColorInput = addWrapper.createEl("input", { type: "color", cls: "typify-hidden-color-input" });
      hiddenColorInput.tabIndex = -1;
      hiddenColorInput.addEventListener("change", (e) => {
        const hex = (e.target as HTMLInputElement).value;
        if (this.colors.length >= this.maxColors) return;
        this.colors.push(hex);
        this.options.onChange?.([...this.colors]);
        this.render();
      });

      addBtn.onClick(() => {
        if (this.colors.length >= this.maxColors) {
          new Notice(t('palette_max_reached').replace('{max}', String(this.maxColors)));
          return;
        }
        hiddenColorInput.click();
      });
    }
  }

  // ─── Details Panel ──────────────────────────────────────────────────

  private buildPanel() {
    this.panelEl.empty();

    this.panelHex = this.panelEl.createSpan({ cls: "typify-panel-hex" });
    const colorContainer = this.panelEl.createDiv({ cls: 'typify-palette-color-picker' });
    this.panelColor = new ColorComponent(colorContainer)
      .onChange(value => {
        if (this.selectedIndex === null) return;
        this.colors[this.selectedIndex] = value;
        this.panelHex.setText(value);
        this.renderSegments();
        this.options.onChange?.([...this.colors]);
      });
    colorContainer.querySelector('input')?.setAttribute('aria-label', t('palette_edit_color'));

    const actions = this.panelEl.createDiv({ cls: "typify-panel-actions" });

    const copyBtn = new ButtonComponent(actions).setIcon('copy').setTooltip(t('palette_copy_aria'))
      .onClick(() => { void this.copySelected(); });
    copyBtn.buttonEl.addClass('clickable-icon');
    copyBtn.buttonEl.setAttribute("aria-label", t('palette_copy_aria'));

    const removeBtn = new ButtonComponent(actions).setIcon('trash-2').setTooltip(t('palette_remove_aria'))
      .onClick(() => { this.removeSelected(); });
    removeBtn.buttonEl.addClass('clickable-icon', 'typify-palette-clear-btn');
    removeBtn.buttonEl.setAttribute("aria-label", t('palette_remove_aria'));
  }

  private updatePanel() {
    const visible = this.selectedIndex !== null;
    if (visible) this.panelEl.addClass("is-visible");
    else this.panelEl.removeClass("is-visible");

    if (visible && this.selectedIndex !== null) {
      const hex = this.colors[this.selectedIndex];
      if (hex) {
        this.panelHex.setText(hex);
        this.panelColor.setValue(hex);
      }
    }
  }

  // ─── Actions ───────────────────────────────────────────────────────────────

  private select(i: number) {
    this.selectedIndex = this.selectedIndex === i ? null : i;
    this.renderSegments();
    this.updatePanel();
  }

  private removeSelected() {
    if (this.selectedIndex === null) return;
    const removedIndex = this.selectedIndex;
    this.colors.splice(removedIndex, 1);
    this.selectedIndex = null;
    this.options.onChange?.([...this.colors]);
    this.renderSegments();
    this.updatePanel();
    const segments = this.stripEl.querySelectorAll<HTMLButtonElement>('.typify-swatch-seg');
    const target = segments[Math.min(removedIndex, segments.length - 1)]
      ?? this.stripEl.querySelector<HTMLButtonElement>('.typify-swatch-add button');
    target?.focus();
  }

  private async copySelected() {
    if (this.selectedIndex === null) return;
    const hex = this.colors[this.selectedIndex];
    if (hex) {
      await navigator.clipboard.writeText(hex);
      new Notice(t('palette_color_copied'));
    }
  }

  public setColors(colors: string[]) {
    this.colors = [...colors];
    this.selectedIndex = null;
    this.render();
  }

}
