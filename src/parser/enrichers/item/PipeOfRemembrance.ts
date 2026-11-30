import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Pipe of Remembrance (Ghosts of Saltmarsh): once per dawn the pipe's smoke lingers for 10 minutes,
 * then reenacts the bearer's deeds for 5. The parse took the 10 minutes as the whole duration.
 */
export default class PipeOfRemembrance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Light the Pipe",
      data: { duration: { value: "15", units: "minute", special: "", override: true } },
    };
  }

}
