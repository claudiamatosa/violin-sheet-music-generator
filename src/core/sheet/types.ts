/** Reading sheet music from PDFs and pictures, which homr-web does in the browser. */

/** Progress: model bytes while the reading tools download, then pages read. The total is 0 until it is known. */
export interface SheetUpdate {
  step: 'tools' | 'pages';
  done: number;
  total: number;
}

export interface SheetReading {
  musicXml: string;
  /** A page had staff lines so close together that some notes may come out wrong. */
  hardToRead: boolean;
}

export interface SheetReader {
  /** Reads the files, in order, as one piece. Fails with an EngineError, or with the signal's reason when stopped. */
  read(files: File[], onUpdate: (update: SheetUpdate) => void, signal: AbortSignal): Promise<SheetReading>;
}
