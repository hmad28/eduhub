export interface BookOptions {
  kanvas: HTMLCanvasElement;
  /** Tanpa gerak: bab langsung berganti. */
  kalem: boolean;
  gambar: Record<"atlas" | "halaman" | "emas" | "sampul" | "materi" | "wajah", string>;
  siap?: () => void;
  gagal?: () => void;
  /** Dipanggil saat benda di buku diklik, dengan letaknya di kanvas. */
  sapa?: (name: string, x: number, y: number) => void;
}

export interface Book {
  ke(progress: number): void;
  masuk(amount: number): void;
  kalem(value: boolean): void;
  selesai(): void;
}

export function openBook(options: BookOptions): Book;
