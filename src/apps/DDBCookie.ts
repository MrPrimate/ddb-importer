import DDBMuncher from "../apps/DDBMuncher";
import { Secrets } from "../lib/_module";

export default class DDBCookie extends FormApplication {

  localCobalt: boolean;

  actor: TImporterActor | null;

  callMuncher: boolean;

  callback: (() => Promise<void> | void) | null;

  constructor({ actor = null, localCobalt = false, callMuncher = false, callback = null }: {
    actor?: TImporterActor | null;
    localCobalt?: boolean;
    callMuncher?: boolean;
    callback?: (() => Promise<void> | void) | null;
  } = {}) {
    super({});
    this.localCobalt = localCobalt;
    this.actor = actor;
    this.callMuncher = callMuncher;
    this.callback = callback;
  }

  static override get defaultOptions() {
    const options = super.defaultOptions;
    options.id = "ddb-importer-cobalt-change";
    options.template = "modules/ddb-importer/handlebars/cobalt.hbs";
    options.width = 500;
    // the window stays open on a failed cookie check and re-renders itself instead
    options.closeOnSubmit = false;
    return options;
  }

  /**
   * Only one cookie window can exist at a time: they share a DOM id, and a second instance rendered
   * while the first is still in the DOM adopts the first one's element, which is then removed when
   * the first closes, leaving the second without an element (setPosition then throws).
   */
  override render(force?: boolean, options?: Application.RenderOptions<FormApplication.Options>): this {
    const existing = Object.values(ui.windows).find((app) => app instanceof DDBCookie && app !== this);
    if (existing) {
      existing.close().then(() => super.render(force, options));
      return this;
    }
    return super.render(force, options);
  }

  override get title() {
    // improve localisation
    // game.i18n.localize("")
    return "DDB Importer Cobalt Cookie";
  }

  /** @override */
  override async getData() {
    const keyPostFix = this.localCobalt && this.actor ? this.actor.id ?? undefined : undefined;
    const cobalt = Secrets.getCobalt(keyPostFix);
    const cobaltStatus = cobalt == "" ? { success: true } : await Secrets.checkCobalt(keyPostFix);
    const expired = !cobaltStatus.success;

    return {
      expired: expired,
      cobaltCookie: cobalt,
      localCobalt: this.localCobalt && this.actor,
      actor: this.actor,
    };
  }

  /** @override */
  async _updateObject(event: any, formData: any) {
    event.preventDefault();
    const keyPostFix = this.localCobalt && this.actor ? this.actor.id ?? undefined : undefined;
    await Secrets.setCobalt(formData["cobalt-cookie"], keyPostFix);

    const cobaltStatus = await Secrets.checkCobalt(keyPostFix);

    if (!cobaltStatus.success) {
      this.render();
      return;
    }

    await this.close();
    if (this.callMuncher) {
      DDBMuncher.open();
    } else if (this.callback) {
      this.callback();
    }

  }
}
