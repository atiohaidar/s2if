<script lang="ts">
    import NoteSection from "$lib/components/NoteSection.svelte";
    import CodeBlock from "$lib/components/CodeBlock.svelte";
    import NoteHeader from "$lib/components/NoteHeader.svelte";
    import BackLink from "$lib/components/BackLink.svelte";
    import Callout from "$lib/components/Callout.svelte";
    import MathBlock from "$lib/components/MathBlock.svelte";
    import Quiz from "$lib/components/Quiz.svelte";
    import CountingSortVisualizer from "./components/CountingSortVisualizer.svelte";
    import SubarrayModuloVisualizer from "./components/SubarrayModuloVisualizer.svelte";
    import KthElementVisualizer from "./components/KthElementVisualizer.svelte";

    const modulQuiz = [
        {
            question: "Kapan teknik array frekuensi paling cocok dipakai?",
            options: [
                "Saat nilai data berada di rentang kecil/terbatas",
                "Saat semua data bilangan real presisi tinggi",
                "Saat K jauh lebih besar dari N",
                "Saat data tidak bisa dipetakan ke indeks"
            ],
            correctIndex: 0,
            explanation:
                "Array frekuensi efektif kalau domain nilai bisa dialamatkan langsung dan rentangnya tidak terlalu besar."
        },
        {
            question: "Dengan prefix sum P, rumus cepat jumlah subarray A[L..R] adalah?",
            options: ["P[R] + P[L-1]", "P[R] - P[L-1]", "P[L] - P[R]", "P[R-1] - P[L]"],
            correctIndex: 1,
            explanation:
                "Jumlah rentang didapat dari akumulasi sampai R dikurangi akumulasi sampai sebelum L."
        }
    ];
</script>

<svelte:head>
    <title>Pencacahan dan Akumulasi Frekuensi - S2IF Notebook</title>
    <meta
        name="description"
        content="Modul 1 DAL: array frekuensi, prefix sum, counting sort, dan aplikasi query rentang data."
    />
</svelte:head>

<article class="note-article">
    <NoteHeader
        title="Pencacahan dan Akumulasi Frekuensi"
        date="13 April 2026"
        status="wip"
        tags={["DAL", "Counting", "Prefix Sum"]}
    />

    <NoteSection title="Tujuan Modul">
        <p>
            Modul ini membahas cara memanfaatkan <strong>frekuensi data</strong> dan
            <strong>akumulasi (prefix sum)</strong> untuk mempercepat komputasi.
            Fokus utamanya: kapan teknik ini lebih tepat dibanding algoritma berbasis
            perbandingan seperti merge sort atau quicksort.
        </p>
        <Callout type="info" title="Intuisi cepat">
            Kalau domain data diketahui dan rentangnya terbatas, kita bisa mengubah
            banyak operasi dari pendekatan <code>O(N log N)</code> menjadi
            <code>O(N + K)</code> atau query <code>O(1)</code>.
        </Callout>
    </NoteSection>

    <NoteSection title="1) Array Frekuensi dan Direct Addressing">
        <p>
            Misal ada array data <code>A</code> berisi bilangan bulat non-negatif.
            Kita buat array bantu <code>C</code> sehingga <code>C[x]</code> menyimpan
            jumlah kemunculan nilai <code>x</code> di <code>A</code>.
        </p>

        <CodeBlock
            language="text"
            filename="count_frequency.txt"
            code={`Kamus:
    A : array of integer
    K, value : integer
    C : array [0..K] of integer

Algoritma function build_frequency(A, K) -> array:
    for value <- 0 to K do
        C[value] <- 0
    end for

    for each value in A do
        C[value] <- C[value] + 1
    end for

    return C`}
        />


        <CodeBlock
            language="text"
            filename="contoh_array_frekuensi.txt"
            code={`Contoh:
A = [2, 1, 2, 0, 3, 2, 1], K = 3

Setelah dicacah:
C[0] = 1
C[1] = 2
C[2] = 3
C[3] = 1

Jadi C = [1, 2, 3, 1]`}
        />

        <p>
            Kompleksitas pencacahan: <code>O(N + K)</code>, dengan:
        </p>
        <ul>
            <li><code>N</code> = jumlah data.</li>
            <li><code>K</code> = nilai maksimum/rentang indeks yang dipakai.</li>
        </ul>

        <Callout type="warning" title="Batasan penting">
            Teknik ini kurang efisien kalau <code>K</code> sangat besar dibanding
            <code>N</code>, atau saat datanya tidak cocok dipetakan ke indeks diskrit.
        </Callout>
    </NoteSection>

    <NoteSection title="2) Prefix Sum (Akumulasi)">
        <p>
            Untuk array <code>A</code>, definisikan prefix sum <code>P</code> sebagai:
        </p>
        <MathBlock latex={"P[k] = \\sum_{i=0}^{k} A[i]"} />
        <p>Versi rekursifnya:</p>
        <MathBlock latex={"P[0]=A[0], \\quad P[k]=P[k-1]+A[k]\\ (k>0)"} />

        <CodeBlock
            language="text"
            filename="build_prefix_sum.txt"
            code={`Kamus:
    A : array of integer
    P : array of integer
    i : integer

Algoritma function build_prefix_sum(A) -> array:
    P[0] <- A[0]
    for i <- 1 to length(A) - 1 do
        P[i] <- P[i - 1] + A[i]
    end for
    return P`}
        />

        <CodeBlock
            language="text"
            filename="contoh_array_prefix_sum.txt"
            code={`Contoh:
A = [4, 1, 3, 2, 5]

P[0] = 4
P[1] = 4 + 1 = 5
P[2] = 5 + 3 = 8
P[3] = 8 + 2 = 10
P[4] = 10 + 5 = 15

Jadi P = [4, 5, 8, 10, 15]`}
        />
    </NoteSection>

    <NoteSection title="3) Range Sum Query dalam O(1)">
        <p>
            Setelah <code>P</code> terbentuk, jumlah subarray <code>A[L..R]</code>
            bisa dihitung konstan:
        </p>
        <MathBlock latex={"\\text{Sum}(L,R)=P[R]-P[L-1]"} />
        <p>
            Kasus khusus jika <code>L = 0</code>:
            <code>Sum(0, R) = P[R]</code>.
        </p>

        <Callout type="tip" title="Kenapa cepat?">
            Kita membayar biaya precompute sekali di awal <code>O(N)</code>, lalu
            setiap query rentang tinggal satu pengurangan.
        </Callout>

        <CodeBlock
            language="text"
            filename="contoh_range_sum_query.txt"
            code={`Pakai array sebelumnya:
A = [4, 1, 3, 2, 5]
P = [4, 5, 8, 10, 15]

Contoh query: L = 1, R = 3
Sum(1,3) = P[3] - P[0] = 10 - 4 = 6

Cek manual:
A[1..3] = [1, 3, 2], jumlah = 6 (sama)`}
        />
    </NoteSection>

    <NoteSection title="4) Counting Sort (Stable, Non-Comparison)">
        <p>
            Counting sort menggunakan frekuensi dan frekuensi kumulatif untuk
            menentukan posisi akhir tiap elemen tanpa perbandingan langsung.
        </p>
        <Callout type="info" title="K itu apa dan dapat dari mana?">
            <p>
                Di counting sort, <code>K</code> adalah <strong>rentang nilai yang perlu ditampung</strong>
                oleh array frekuensi, bukan jumlah data.
            </p>
            <p>
                Kalau data dimulai dari 0, biasanya dipakai:
                <code>K = max(A)</code>, sehingga ukuran array frekuensi adalah <code>K + 1</code>.
            </p>
            <p>
                Kalau data tidak dimulai dari 0 (misal ada nilai negatif), pakai offset:
                <code>idx = value - min(A)</code> dan ukuran frekuensi menjadi
                <code>max(A) - min(A) + 1</code>.
            </p>
        </Callout>

        <ol>
            <li>Hitung frekuensi elemen ke array <code>C</code>.</li>
            <li>
                Ubah <code>C</code> menjadi kumulatif, sehingga <code>C[x]</code>
                menyatakan jumlah elemen <code>&lt;= x</code>.
            </li>
            <li>Tempatkan elemen ke array hasil <code>B</code>.</li>
            <li>Iterasi mundur untuk menjaga stabilitas.</li>
        </ol>

        <Callout type="tip" title="Visualisasi Interaktif">
            Pakai visualizer di bawah untuk lihat step-by-step alur counting sort itu ngapain:
        </Callout>

        <CountingSortVisualizer />

        <CodeBlock
            language="text"
            filename="counting_sort.txt"
            code={`Kamus:
    A : array of integer
    K, i, value : integer
    C : array [0..K] of integer
    B : array of integer

Algoritma function counting_sort(A, K) -> array:
    // TAHAP 1: Hitung frekuensi setiap nilai
    for i <- 0 to K do
        C[i] <- 0
    end for
    for each value in A do
        C[value] <- C[value] + 1
    end for

    // TAHAP 2: Ubah C menjadi frekuensi kumulatif
    // C[i] sekarang menyatakan: "banyak elemen <= i"
    for i <- 1 to K do
        C[i] <- C[i] + C[i - 1]
    end for

    // TAHAP 3: Tempatkan elemen ke posisi final
    // Iterasi MUNDUR agar stabilitas terjaga
    for i <- length(A) - 1 down to 0 do
        value <- A[i]
        C[value] <- C[value] - 1
        B[C[value]] <- value
    end for

    return B`}
        />

        <CodeBlock
            language="text"
            filename="contoh_counting_sort.txt"
            code={`Contoh:
A = [3, 1, 2, 3, 0, 1], K = 3

Frekuensi awal C:
[1, 2, 1, 2]

Kumulatif C:
[1, 3, 4, 6]

Hasil urut B:
[0, 1, 1, 2, 3, 3]`}
        />

    <CodeBlock
        language="text"
        filename="contoh_dapatkan_k.txt"
        code={`Cara dapat K dari array:

1) Jika A mulai dari 0
A = [3, 1, 2, 3, 0, 1]
min = 0, max = 3
K = max = 3
ukuran C = K + 1 = 4 (indeks 0..3)

2) Jika A tidak mulai dari 0
A = [5, 7, 5, 6]
min = 5, max = 7
rentang = max - min + 1 = 3
pakai offset: idx = value - 5
5 -> 0, 6 -> 1, 7 -> 2`}
    />

        <p>
            Kompleksitas counting sort:
        </p>
        <ul>
            <li>Waktu: <code>O(N + K)</code></li>
            <li>Ruang: <code>O(N + K)</code></li>
        </ul>
        <Callout type="warning" title="Kenapa K penting?">
            Semakin besar <code>K</code>, semakin besar memory untuk array frekuensi.
            Jadi counting sort bagus kalau rentang nilai data tidak terlalu lebar.
        </Callout>
    </NoteSection>

    <NoteSection title="5) Rank Query dan Median dari Kumulatif Frekuensi">
        <p>
            Jika kita sudah memiliki array frekuensi kumulatif <code>C</code> (di mana <code>C[i]</code> adalah jumlah elemen <code>&le; i</code>), kita bisa menjawab query statistik dengan sangat cepat.
        </p>

        <h3>A. Query Rank (Berapa banyak elemen &lt; x?)</h3>
        <p>
            Operasi ini sangat sederhana: jumlah elemen yang nilainya lebih kecil dari <code>x</code> 
            adalah nilai akumulasi tepat sebelum <code>x</code>.
        </p>
        <CodeBlock
            language="text"
            filename="pseudocode_rank.txt"
            code={`Algoritma function get_rank(x, C):
    if x <= 0 then
        return 0
    else
        return C[x - 1]`}
        />

        <h3>B. Query K-th Element (Mencari Median)</h3>
        <p>
            Untuk mencari <strong>Median</strong>, kita perlu mencari nilai <code>x</code> yang menempati urutan ke-<code>N/2</code>. 
            Secara umum, ini adalah mencari nilai <code>x</code> terkecil sehingga <code>C[x] &ge; k</code>.
        </p>
        
        <div class="explanation-grid" style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.5rem; margin-bottom: 1rem;">
            <div class="explanation-card" style="background: var(--color-surface-soft); padding: 1rem; border-radius: var(--radius);">
                <h4 style="margin-top: 0;">Cara 1: Linear Scan — O(K)</h4>
                <p style="font-size: 0.9rem;">Iterasi dari indeks 0 sampai ketemu nilai yang memenuhi syarat. Cocok jika K kecil.</p>
            </div>
            <div class="explanation-card" style="background: var(--color-surface-soft); padding: 1rem; border-radius: var(--radius);">
                <h4 style="margin-top: 0;">Cara 2: Binary Search — O(log K)</h4>
                <p style="font-size: 0.9rem;">Karena array kumulatif <code>C</code> pasti terurut naik, kita bisa pakai Binary Search untuk cari nilai target.</p>
            </div>
        </div>

        <CodeBlock
            language="text"
            filename="pseudocode_kth_element.txt"
            code={`// Mencari nilai data yang berada di urutan ke-k
Algoritma function find_kth(k, C, K):
    low <- 0
    high <- K
    ans <- K

    while low <= high do
        mid <- (low + high) / 2
        if C[mid] >= k then
            ans <- mid      // Simpan kandidat, coba cari yang lebih kecil
            high <- mid - 1
        else
            low <- mid + 1
        end if
    end while

    return ans

// Untuk mencari median N data:
median <- find_kth(ceil(N/2), C, K)`}
        />

        <Callout type="tip" title="Contoh Trace">
            <p>Data: <code>[0, 1, 1, 2, 3, 3]</code>, maka <code>C = [1, 3, 4, 6]</code>, <code>N = 6</code>.</p>
            <p>Cari median (elemen ke-3): <code>find_kth(3, C, 3)</code></p>
            <ul>
                <li>Cek <code>mid=1</code>: <code>C[1]=3</code>. Karena <code>3 &ge; 3</code>, <code>ans=1</code>, <code>high=0</code>.</li>
                <li>Cek <code>mid=0</code>: <code>C[0]=1</code>. Karena <code>1 &lt; 3</code>, <code>low=1</code>.</li>
                <li>Selesai. Jawabannya <strong>1</strong>.</li>
            </ul>
        </Callout>

        <Callout type="tip" title="Visualisasi Interaktif: Mencari Elemen ke-k">
            <p>
                Gunakan visualizer di bawah untuk melihat bagaimana Binary Search bekerja pada array kumulatif. 
                Pilih nilai <strong>k</strong> (misal k=5 untuk median dari 10 data), lalu tekan langkah berikutnya.
            </p>
        </Callout>

        <KthElementVisualizer />

        <div class="explanation-box" style="background: var(--color-surface-soft); padding: 1.5rem; border-radius: var(--radius); margin-top: 1rem; border: 1px solid var(--color-line);">
            <h4 style="margin-top: 0; color: var(--color-link);">📌 Memahami Variabel Kunci</h4>
            <ul style="list-style: none; padding: 0;">
                <li style="margin-bottom: 1rem;">
                    <strong>k (Target):</strong> Posisi urutan yang dicari (contoh: k=5 berarti kita cari data urutan ke-5). 
                    Dalam median, k adalah <MathBlock latex="N/2" displayMode={false} />.
                </li>
                <li>
                    <strong>indeks / ans (Hasil):</strong> Mewakili <strong>Nilai Data</strong> itu sendiri. 
                    Kita mencari indeks terkecil yang frekuensi kumulatifnya sudah mencakup target <code>k</code>.
                </li>
            </ul>
            <p style="font-size: 0.9rem; font-style: italic; opacity: 0.8;">
                Ingat: Di array frekuensi, <strong>indeks adalah nilai datanya</strong>, sedangkan <strong>isi array adalah jumlah kemunculannya</strong>.
            </p>
        </div>
    </NoteSection>

    <NoteSection title="6) Kapan Teknik Ini Dipakai?">
        <ul>
            <li>Rentang nilai data kecil sampai sedang.</li>
            <li>Banyak query rentang pada data statik.</li>
            <li>Butuh pengurutan stabil tanpa perbandingan langsung.</li>
        </ul>
        <Callout type="warning" title="Hindari jika">
            Domain data sangat besar (misal sampai <code>10^18</code>) sementara
            jumlah data kecil, karena memory untuk array frekuensi jadi tidak realistis.
        </Callout>
    </NoteSection>

    <NoteSection title="7) Soal Latihan + Cara Pengerjaan">
        <p>
            Berikut latihan dari diktat, lengkap dengan alur penyelesaian yang bisa kamu
            jadikan template berpikir saat ngerjain soal sejenis.
        </p>

        <h4>Latihan 1: Subarray Sum Divisible by M</h4>
        <p>
            <strong>Soal:</strong> Diberikan array <code>A</code> berisi <code>N</code>
            integer. Hitung banyak subarray (berurutan langsung) yang jumlahnya habis dibagi <code>M</code>.
        </p>
        <p><strong>Ide utama:</strong> prefix sum modulo + frekuensi modulo.</p>
        <Callout type="info" title="Kenapa langkahnya seperti itu?" scrollX={true}>
            <p>
                Kita bikin <strong>prefix sum</strong> supaya jumlah subarray bisa diubah
                dari masalah "jumlah elemen di tengah" menjadi "selisih dua akumulasi".
                Kalau <code>pref[r]</code> adalah jumlah dari awal sampai indeks <code>r</code>,
                maka jumlah subarray <code>A[l..r]</code> adalah:
            </p>
            <MathBlock latex={String.raw`\text{sum}(l,r)=pref[r]-pref[l-1]`} />
            <p>
                Setelah itu kita ambil <strong>modulo tiap prefix</strong> karena yang kita
                pedulikan cuma apakah jumlah subarray <em>habis dibagi</em> <code>M</code> atau tidak.
                Kalau dua prefix punya sisa yang sama saat dibagi <code>M</code>, selisihnya pasti kelipatan <code>M</code>.
            </p>
            <MathBlock
                latex={String.raw`pref[r] \equiv pref[l-1] \pmod{M}`}
            />
            <MathBlock latex={String.raw`\Rightarrow pref[r]-pref[l-1] \equiv 0 \pmod{M}`} />
            <Callout type="info" title="Maksud kalimat ini apa?" scrollX={true}>
                <p>
                    Kalau dua bilangan punya sisa pembagian yang sama terhadap <code>M</code>,
                    berarti dua bilangan itu beda sebesar kelipatan <code>M</code>.
                </p>
                <MathBlock latex={String.raw`a \equiv b \pmod{M} \iff a-b = kM,\ k \in \mathbb{Z}`} />
                <p>
                    Contoh: ambil <code>M = 5</code>, <code>a = 27</code>, <code>b = 12</code>.
                    Keduanya sisa <code>2</code> saat dibagi <code>5</code>, jadi:
                </p>
                <MathBlock latex={String.raw`27-12=15=3 \times 5`} />
                <p>
                    Selisihnya kelipatan <code>5</code>. Itu persis alasan kenapa pada prefix sum,
                    dua prefix dengan remainder sama akan menghasilkan jumlah subarray yang habis dibagi <code>M</code>.
                </p>
            </Callout>
            <p>
                Artinya selisih dua prefix tersebut adalah kelipatan <code>M</code>,
                jadi jumlah subarray-nya habis dibagi <code>M</code>.
            </p>
            <p>
                Jadi <code>freq</code> dipakai untuk menghitung berapa kali tiap sisa modulo sudah muncul,
                sedangkan <code>ans</code> adalah total subarray valid yang sudah ditemukan sampai saat ini.
            </p>
        </Callout>

       

        <ol>
            <li>Bangun prefix sum: <code>pref[i] = A[0] + ... + A[i]</code> agar sum subarray bisa diubah jadi selisih dua nilai.</li>
            <li>Ambil modulo tiap prefix: <code>r = pref[i] mod M</code> karena kita hanya perlu tahu sisa pembagian terhadap <code>M</code>.</li>
            <li>
                Dua prefix dengan modulo sama berarti selisihnya habis dibagi <code>M</code>.
                Itu sebabnya pasangan prefix dengan remainder sama dihitung sebagai subarray valid.
            </li>
            <li>
                Simpan frekuensi tiap remainder di array/map <code>freq</code>, lalu
                setiap prefix baru menambah <code>ans</code> sebanyak jumlah prefix sebelumnya yang punya remainder sama.
            </li>
        </ol>
        <CodeBlock
            language="text"
            filename="alur_latihan1.txt"
            code={`Contoh kecil:
A = [2, 1, 2, 1], M = 3

Prefix sum dan remainder:
0   -> 0 mod 3 = 0
2   -> 2 mod 3 = 2
3   -> 0 mod 3 = 0
5   -> 2 mod 3 = 2
6   -> 0 mod 3 = 0

freq menyimpan berapa kali remainder muncul.
ans menambah setiap kali remainder yang sama muncul lagi.

Hasil akhir:
remainder 0 muncul 3 kali -> C(3,2)=3 pasangan
remainder 2 muncul 2 kali -> C(2,2)=1 pasangan
total ans = 4`}
        />
        <CodeBlock
            language="text"
            filename="latihan1_subarray_divisible.txt"
            code={`Kamus:
    A : array of integer
    M, pref, ans, x : integer
    freq : array [0..M-1] of integer

Algoritma function count_subarray_divisible(A, M) -> integer:
    for x <- 0 to M - 1 do
        freq[x] <- 0
    end for
    freq[0] <- 1    // prefix kosong: sisa 0 sudah ada sekali
    pref <- 0
    ans <- 0

    for each x in A do
        pref <- (pref + x) mod M
        ans <- ans + freq[pref]
        freq[pref] <- freq[pref] + 1
    end for

    return ans`}
        />
         <Callout type="tip" title="Visualisasi Langkah Soal 1">
            Jalankan visualizer berikut untuk melihat proses update <code>pref</code>,
            <code>freq</code>, dan <code>ans</code> di setiap iterasi.
        </Callout>

        <SubarrayModuloVisualizer />
        <p>
            Kompleksitas: waktu <code>O(N)</code>, ruang <code>O(M)</code>.
        </p>

        <h4>Latihan 2: Static Range Sum Updates (Difference Array)</h4>
        <p>
            <strong>Soal:</strong> Array <code>A</code> awalnya nol semua.
            Ada <code>Q</code> operasi <code>(L, R, V)</code> yang artinya tambahkan
            <code>V</code> ke semua indeks dari <code>L</code> sampai <code>R</code>.
            Diminta hasil akhir array.
        </p>
        <p><strong>Ide utama:</strong> jangan update satu rentang satu per satu, pakai difference array.</p>
        <ol>
            <li>Buat array beda <code>D</code> ukuran <code>N+1</code> (awal nol).</li>
            <li>Untuk tiap operasi: <code>D[L] += V</code>, <code>D[R+1] -= V</code> (jika valid).</li>
            <li>Ambil prefix sum dari <code>D</code> untuk mendapatkan <code>A</code> final.</li>
        </ol>
        <CodeBlock
            language="text"
            filename="latihan2_difference_array.txt"
            code={`Kamus:
    N, i, running : integer
    L, R, V : integer
    D : array [0..N] of integer
    A : array [0..N-1] of integer
    updates : array of (L, R, V)

Algoritma function apply_range_updates(N, updates) -> array:
    for i <- 0 to N do
        D[i] <- 0
    end for

    for each (L, R, V) in updates do
        D[L] <- D[L] + V
        if R + 1 < N then
            D[R + 1] <- D[R + 1] - V
        end if
    end for

    running <- 0
    for i <- 0 to N - 1 do
        running <- running + D[i]
        A[i] <- running
    end for

    return A`}
        />
        <p>
            Kompleksitas: waktu <code>O(N + Q)</code>, ruang <code>O(N)</code>.
        </p>

        <h4>Latihan 3: Median of Medians (Konseptual)</h4>
        <p>
            <strong>Soal:</strong> Kenapa counting sort tidak cocok untuk
            rentang nilai sangat besar (misal <code>K = 10^18</code>) saat mencari median?
            Alternatif apa yang tetap deterministic <code>O(N)</code>?
        </p>
        <ol>
            <li>
                Counting sort butuh array frekuensi ukuran sekitar <code>K</code>, jadi
                tidak realistis untuk memory kalau <code>K</code> sangat besar.
            </li>
            <li>
                Gunakan algoritma <strong>Median of Medians</strong> (selection deterministic),
                yang mencari elemen ke-k tanpa mengurutkan seluruh array.
            </li>
            <li>
                Waktu terjamin <code>O(N)</code>, cocok untuk domain nilai besar.
            </li>
        </ol>
        <Callout type="tip" title="Ringkasan keputusan metode">
            Jika rentang nilai kecil -> counting/frequency-based bisa sangat cepat.
            Jika rentang nilai ekstrem besar -> pakai selection algorithm seperti
            median of medians untuk median/elemen ke-k.
        </Callout>
    </NoteSection>

    <NoteSection title="Kuis Ringkas">
        <Quiz questions={modulQuiz} />
    </NoteSection>

    <NoteSection title="Rujukan">
        <ol>
            <li>
                CLRS, <em>Introduction to Algorithms</em>, Bab 8 (Sorting in Linear Time).
            </li>
            <li>
                Antti Laaksonen, <em>Competitive Programmer's Handbook</em>, Bab 9
                (Range Queries).
            </li>
            <li>
                Diktat DAL Modul 1: Pencacahan dan Akumulasi Frekuensi (Tim Pengajar
                S2-IF Tel-U, draft 21 Februari 2026).
            </li>
        </ol>
    </NoteSection>

    <BackLink href="/semester-1/algoritma-lanjut" label="Kembali" />
</article>
