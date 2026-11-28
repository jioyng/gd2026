using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class SpriteTool
{
    static int[] Read(Bitmap b) {
        var r = new Rectangle(0, 0, b.Width, b.Height);
        var d = b.LockBits(r, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        var a = new int[b.Width * b.Height];
        Marshal.Copy(d.Scan0, a, 0, a.Length);
        b.UnlockBits(d);
        return a;
    }
    static Bitmap Write(int[] a, int w, int h) {
        var b = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        var d = b.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        Marshal.Copy(a, 0, d.Scan0, a.Length);
        b.UnlockBits(d);
        return b;
    }
    static int A(int c) { return (c >> 24) & 255; }
    static int R(int c) { return (c >> 16) & 255; }
    static int G(int c) { return (c >> 8) & 255; }
    static int B(int c) { return c & 255; }
    static int Pack(int a, int r, int g, int b) {
        return (Clamp(a) << 24) | (Clamp(r) << 16) | (Clamp(g) << 8) | Clamp(b);
    }
    static int Clamp(double v) { return v < 0 ? 0 : (v > 255 ? 255 : (int)(v + 0.5)); }

    // 체크무늬(가짜 투명) 배경 제거 -> 진짜 투명 PNG, 내용물 크기로 잘라냄
    public static Bitmap RemoveChecker(string path)
    {
        var src = new Bitmap(path);
        int w = src.Width, h = src.Height;
        var px = Read(src);
        src.Dispose();

        // 체크무늬 두 색과 칸 크기 추정 (왼쪽 위 모서리 기준)
        var lums = new List<int>();
        for (int y = 0; y < 60; y++) for (int x = 0; x < 60; x++) { int c = px[y * w + x]; lums.Add((R(c) + G(c) + B(c)) / 3); }
        lums.Sort();
        int lo = lums[lums.Count / 8], hi = lums[lums.Count * 7 / 8];
        int mid = (lo + hi) / 2;
        // AI가 그린 체크무늬는 칸 크기가 조금씩 달라서, 가장자리에서 실제 경계선을 찾음
        var colB = Bounds(px, w, h, true, 3, mid);
        var rowL = Bounds(px, w, h, false, 3, mid);
        var rowR = Bounds(px, w, h, false, w - 4, mid);
        var rowB = rowR.Count > rowL.Count ? rowR : rowL;
        bool phase = Lum(px[3 * w + 3]) > mid;   // 왼쪽 위 칸이 밝은지

        Func<int, int, int> bg = (x, y) => {
            int ci = Index(colB, x), rj = Index(rowB, y);
            bool nearEdge = NearBound(colB, x) || NearBound(rowB, y);
            if (nearEdge) return (lo + hi) / 2;
            bool light = (((ci + rj) % 2) == 0) == phase;
            return light ? hi : lo;
        };

        // 테두리에서 시작해 배경처럼 보이는 픽셀만 채워나감
        var isBg = new bool[w * h];
        var q = new Queue<int>();
        Func<int, bool> bgLike = (i) => {
            int c = px[i]; int r = R(c), g = G(c), b = B(c);
            int mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
            if (mx - mn > 16) return false;
            int l = (r + g + b) / 3;
            return l >= lo - 12 && l <= hi + 12;   //두 칸 색 사이(경계선 포함)의 회색
        };
        for (int x = 0; x < w; x++) { Seed(x, 0, w, px, isBg, q, bgLike); Seed(x, h - 1, w, px, isBg, q, bgLike); }
        for (int y = 0; y < h; y++) { Seed(0, y, w, px, isBg, q, bgLike); Seed(w - 1, y, w, px, isBg, q, bgLike); }
        while (q.Count > 0) {
            int i = q.Dequeue(); int x = i % w, y = i / w;
            if (x > 0) Seed(x - 1, y, w, px, isBg, q, bgLike);
            if (x < w - 1) Seed(x + 1, y, w, px, isBg, q, bgLike);
            if (y > 0) Seed(x, y - 1, w, px, isBg, q, bgLike);
            if (y < h - 1) Seed(x, y + 1, w, px, isBg, q, bgLike);
        }

        // 배경에서 3픽셀 이상 떨어진 안쪽은 무조건 불투명(몸체 하이라이트가 비치지 않도록)
        var nearBg = new bool[w * h];
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
            if (!isBg[y * w + x]) continue;
            for (int dy = -3; dy <= 3; dy++) for (int dx = -3; dx <= 3; dx++) {
                int nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                nearBg[ny * w + nx] = true;
            }
        }
        var outp = new int[w * h];
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
            int i = y * w + x;
            if (isBg[i]) { outp[i] = 0; continue; }
            int c = px[i]; double r = R(c), g = G(c), b = B(c);
            if (!nearBg[i]) { outp[i] = Pack(255, (int)r, (int)g, (int)b); continue; }
            double bv = bg(x, y);
            // 배경보다 어두운 채널이 있으면 = 기체 몸체(불투명)
            if (r < bv - 14 || g < bv - 14 || b < bv - 14) { outp[i] = Pack(255, (int)r, (int)g, (int)b); continue; }
            // 그 외(빛/불꽃)는 배경색을 빼서 반투명으로 (color to alpha)
            double ar = Math.Abs(r - bv) / (r >= bv ? 255 - bv : bv);
            double ag = Math.Abs(g - bv) / (g >= bv ? 255 - bv : bv);
            double ab = Math.Abs(b - bv) / (b >= bv ? 255 - bv : bv);
            double al = Math.Max(ar, Math.Max(ag, ab));
            if (al < 0.04) { outp[i] = 0; continue; }
            if (al > 1) al = 1;
            outp[i] = Pack((int)(al * 255), (int)(bv + (r - bv) / al), (int)(bv + (g - bv) / al), (int)(bv + (b - bv) / al));
        }

        // 작은 조각(워터마크 등) 제거
        RemoveSmall(outp, w, h, 2500);

        // 내용물 크기로 자르기
        int x0 = w, y0 = h, x1 = 0, y1 = 0;
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (A(outp[y * w + x]) > 20) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
        var full = Write(outp, w, h);
        var crop = full.Clone(new Rectangle(x0, y0, x1 - x0 + 1, y1 - y0 + 1), PixelFormat.Format32bppArgb);
        full.Dispose();
        return crop;
    }

    static int Lum(int c) { return (R(c) + G(c) + B(c)) / 3; }

    // 한 줄(가로 또는 세로)을 따라가며 밝은칸/어두운칸이 바뀌는 위치 목록
    static List<int> Bounds(int[] px, int w, int h, bool horizontal, int fixedPos, int mid) {
        var list = new List<int>();
        int n = horizontal ? w : h; int prevCls = -1; int lastB = -100;
        for (int t = 0; t < n; t++) {
            int c = horizontal ? px[fixedPos * w + t] : px[t * w + fixedPos];
            int r = R(c), g = G(c), b = B(c);
            int mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
            if (mx - mn > 16) continue;                 // 기체/빛이 걸친 곳은 건너뜀
            int cls = (r + g + b) / 3 > mid ? 1 : 0;
            if (prevCls >= 0 && cls != prevCls) {
                // 건너뛴 구간이 길면 그 사이 경계 수를 칸 크기로 추정
                if (list.Count >= 2 && t - lastB > 40) {
                    int cell = (list[list.Count - 1] - list[0]) / Math.Max(1, list.Count - 1);
                    if (cell > 8) { int k = (int)Math.Round((t - lastB) / (double)cell); for (int m = 1; m < k; m++) list.Add(lastB + (t - lastB) * m / k); }
                }
                list.Add(t); lastB = t;
            }
            prevCls = cls;
        }
        return list;
    }
    static int Index(List<int> bounds, int v) { int i = 0; while (i < bounds.Count && bounds[i] <= v) i++; return i; }
    static bool NearBound(List<int> bounds, int v) { foreach (int b in bounds) if (Math.Abs(b - v) <= 1) return true; return false; }
    static void Seed(int x, int y, int w, int[] px, bool[] isBg, Queue<int> q, Func<int, bool> ok) {
        int i = y * w + x; if (isBg[i]) return; if (!ok(i)) return; isBg[i] = true; q.Enqueue(i);
    }

    static void RemoveSmall(int[] p, int w, int h, int minSize) {
        var lab = new int[w * h]; int id = 0;
        var q = new Queue<int>(); var members = new List<int>();
        for (int s = 0; s < p.Length; s++) {
            if (lab[s] != 0 || A(p[s]) <= 30) continue;
            id++; members.Clear(); lab[s] = id; q.Enqueue(s);
            while (q.Count > 0) {
                int i = q.Dequeue(); members.Add(i); int x = i % w, y = i / w;
                for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
                    int nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                    int j = ny * w + nx; if (lab[j] == 0 && A(p[j]) > 30) { lab[j] = id; q.Enqueue(j); }
                }
            }
            if (members.Count < minSize) foreach (int i in members) p[i] = 0;
        }
        // 남은 아주 옅은 픽셀 중 큰 덩어리와 떨어진 것도 정리
        for (int i = 0; i < p.Length; i++) if (A(p[i]) <= 30 && A(p[i]) > 0) {
            int x = i % w, y = i / w; bool near = false;
            for (int dy = -6; dy <= 6 && !near; dy += 3) for (int dx = -6; dx <= 6 && !near; dx += 3) {
                int nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                if (lab[ny * w + nx] != 0 && A(p[ny * w + nx]) > 30) near = true;
            }
            if (!near) p[i] = 0;
        }
    }

    // 색 바꾸기: 파란 몸체(채도 있고 너무 밝지 않은 픽셀)만 목표 색상으로
    // hue: 목표 색상(0~360, 음수면 유지), satMul/valMul: 채도/밝기 배율
    public static Bitmap Recolor(Bitmap src, double hue, double satMul, double valMul, bool shiftGlow)
    { return Recolor(src, hue, satMul, valMul, shiftGlow, 0); }

    // minV: 이보다 어두운 픽셀(우주 배경 등)은 그대로 둠
    public static Bitmap Recolor(Bitmap src, double hue, double satMul, double valMul, bool shiftGlow, double minV)
    {
        int w = src.Width, h = src.Height; var p = Read(src);
        for (int i = 0; i < p.Length; i++) {
            int c = p[i]; int a = A(c); if (a == 0) continue;
            double r = R(c) / 255.0, g = G(c) / 255.0, b = B(c) / 255.0;
            double mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
            double v = mx, s = mx == 0 ? 0 : (mx - mn) / mx, hh = 0;
            if (mx != mn) {
                if (mx == r) hh = 60 * (((g - b) / (mx - mn)) % 6);
                else if (mx == g) hh = 60 * ((b - r) / (mx - mn) + 2);
                else hh = 60 * ((r - g) / (mx - mn) + 4);
            }
            if (hh < 0) hh += 360;
            bool blueish = hh > 175 && hh < 265;
            bool glow = v > 0.86 && s < 0.55;
            if (!blueish || (glow && !shiftGlow)) continue;
            if (v < minV) continue;
            if (minV > 0 && s < 0.42) continue;   // 주변 빛 번짐(채도 낮음)은 그대로
            if (minV > 0 && v < minV + 0.12) { /* 경계는 살짝만 */ s *= (v - minV) / 0.12; }
            double nh = hue < 0 ? hh : hue + (hh - 222) * 0.3;
            if (nh < 0) nh += 360; if (nh >= 360) nh -= 360;
            double ns = Math.Min(1, s * satMul), nv = Math.Min(1, v * valMul);
            double C = nv * ns, X = C * (1 - Math.Abs((nh / 60) % 2 - 1)), m = nv - C;
            double rr = 0, gg = 0, bb = 0;
            if (nh < 60) { rr = C; gg = X; } else if (nh < 120) { rr = X; gg = C; } else if (nh < 180) { gg = C; bb = X; }
            else if (nh < 240) { gg = X; bb = C; } else if (nh < 300) { rr = X; bb = C; } else { rr = C; bb = X; }
            p[i] = Pack(a, (int)((rr + m) * 255), (int)((gg + m) * 255), (int)((bb + m) * 255));
        }
        return Write(p, w, h);
    }

    // 기체 02 (여성형 레드): 진홍 장갑 + 분홍빛 흰 하이라이트 + 핫핑크 발광
    public static Bitmap Rose(Bitmap src)
    {
        int w = src.Width, h = src.Height; var p = Read(src);
        for (int i = 0; i < p.Length; i++) {
            int c = p[i]; int a = A(c); if (a == 0) continue;
            double r = R(c) / 255.0, g = G(c) / 255.0, b = B(c) / 255.0;
            double mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
            double v = mx, s = mx == 0 ? 0 : (mx - mn) / mx, hh = 0;
            if (mx != mn) {
                if (mx == r) hh = 60 * (((g - b) / (mx - mn)) % 6);
                else if (mx == g) hh = 60 * ((b - r) / (mx - mn) + 2);
                else hh = 60 * ((r - g) / (mx - mn) + 4);
            }
            if (hh < 0) hh += 360;
            double nh, ns, nv;
            bool blueish = hh > 165 && hh < 275;
            if (blueish && v > 0.82 && s > 0.25) { nh = 325; ns = Math.Min(1, s * 1.1 + 0.15); nv = v; }        // 발광부 -> 핫핑크
            else if (blueish && s > 0.13) { nh = 350 + (hh - 222) * 0.15; ns = Math.Min(1, Math.Max(0.62, s * 1.08)); nv = Math.Min(1, v * 0.97); } // 장갑 -> 진홍
            else if (hh > 15 && hh < 75 && s > 0.25 && v > 0.35) { nh = 338; ns = 0.28; nv = Math.Min(1, v * 1.2 + 0.08); }  // 금색 장식 -> 연분홍 펄
            else if (s < 0.22 && v > 0.55) { nh = 345; ns = 0.10 + (1 - v) * 0.25; nv = Math.Min(1, v * 1.02); }  // 흰 장갑 -> 분홍빛 흰색
            else { nh = 352; ns = Math.Min(1, s * 0.6 + 0.18); nv = v; }                                         // 어두운 기계부 -> 따뜻한 검붉은색
            if (nh < 0) nh += 360; if (nh >= 360) nh -= 360;
            double C = nv * ns, X = C * (1 - Math.Abs((nh / 60) % 2 - 1)), m = nv - C;
            double rr = 0, gg = 0, bb = 0;
            if (nh < 60) { rr = C; gg = X; } else if (nh < 120) { rr = X; gg = C; } else if (nh < 180) { gg = C; bb = X; }
            else if (nh < 240) { gg = X; bb = C; } else if (nh < 300) { rr = X; bb = C; } else { rr = C; bb = X; }
            p[i] = Pack(a, (int)((rr + m) * 255), (int)((gg + m) * 255), (int)((bb + m) * 255));
        }
        return Write(p, w, h);
    }

    // 잘록한 허리 실루엣: 세로 위치마다 가로 폭을 다르게 (어깨 좁게, 허리 잘록, 골반 살짝, 다리 날씬)
    // upright=false 면 (옆으로 나는 자세) 전체를 위아래로 조금 날씬하게만
    public static Bitmap Hourglass(Bitmap src, bool upright)
    {
        int w = src.Width, h = src.Height; var p = Read(src);
        int x0 = w, x1 = -1, y0 = h, y1 = -1;
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (A(p[y * w + x]) > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return Write(p, w, h);
        var o = new int[w * h];
        double cx = (x0 + x1) / 2.0, cy = (y0 + y1) / 2.0;
        double[] ks = { 0.0, 0.88, 0.18, 0.86, 0.32, 0.84, 0.48, 0.70, 0.62, 0.80, 0.80, 0.74, 1.0, 0.72 };
        for (int y = 0; y < h; y++) {
            double t = (y - y0) / (double)Math.Max(1, y1 - y0); if (t < 0) t = 0; if (t > 1) t = 1;
            double k = 0.82;
            if (upright) {
                for (int j = 0; j < ks.Length - 2; j += 2) if (t >= ks[j] && t <= ks[j + 2]) {
                    double u = (t - ks[j]) / (ks[j + 2] - ks[j]); u = u * u * (3 - 2 * u);
                    k = ks[j + 1] + (ks[j + 3] - ks[j + 1]) * u; break; }
            }
            for (int x = 0; x < w; x++) {
                double sx, sy;
                if (upright) { sx = cx + (x - cx) / k; sy = y; }
                else { sx = x; sy = cy + (y - cy) / 0.86; }
                o[y * w + x] = Sample(p, w, h, sx, sy);
            }
        }
        return Write(o, w, h);
    }
    static int Sample(int[] p, int w, int h, double x, double y) {
        int ix = (int)Math.Floor(x), iy = (int)Math.Floor(y); double fx = x - ix, fy = y - iy;
        double sa = 0, sr = 0, sg = 0, sb = 0;
        for (int dy = 0; dy < 2; dy++) for (int dx = 0; dx < 2; dx++) {
            int xx = ix + dx, yy = iy + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            double wt = (dx == 1 ? fx : 1 - fx) * (dy == 1 ? fy : 1 - fy); int c = p[yy * w + xx]; double a = A(c) * wt;
            sa += a; sr += R(c) * a; sg += G(c) * a; sb += B(c) * a; }
        if (sa <= 0.5) return 0;
        return Pack((int)Math.Min(255, sa), (int)(sr / sa), (int)(sg / sa), (int)(sb / sa));
    }

    // 바깥쪽 빛 테두리 (방어막/워프)
    public static Bitmap Glow(Bitmap src, Color col, int radius, double strength)
    {
        int w = src.Width + radius * 2, h = src.Height + radius * 2;
        var canvas = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(canvas)) g.DrawImage(src, radius, radius, src.Width, src.Height);
        var p = Read(canvas);
        var alpha = new double[w * h];
        for (int i = 0; i < p.Length; i++) alpha[i] = A(p[i]) / 255.0;
        var bl = BoxBlur(BoxBlur(BoxBlur(alpha, w, h, radius / 3 + 1), w, h, radius / 3 + 1), w, h, radius / 3 + 1);
        var outp = new int[w * h];
        for (int i = 0; i < p.Length; i++) {
            double ga = Math.Min(1, bl[i] * strength);
            double sa = A(p[i]) / 255.0;
            double oa = sa + ga * (1 - sa);
            if (oa <= 0) { outp[i] = 0; continue; }
            double r = (R(p[i]) * sa + col.R * ga * (1 - sa)) / oa;
            double gg = (G(p[i]) * sa + col.G * ga * (1 - sa)) / oa;
            double b = (B(p[i]) * sa + col.B * ga * (1 - sa)) / oa;
            outp[i] = Pack((int)(oa * 255), (int)r, (int)gg, (int)b);
        }
        canvas.Dispose();
        return Write(outp, w, h);
    }

    static double[] BoxBlur(double[] a, int w, int h, int r) {
        var t = new double[a.Length]; var o = new double[a.Length];
        for (int y = 0; y < h; y++) { double s = 0; for (int x = -r; x <= r; x++) s += a[y * w + Math.Min(w - 1, Math.Max(0, x))];
            for (int x = 0; x < w; x++) { t[y * w + x] = s / (2 * r + 1); s += a[y * w + Math.Min(w - 1, x + r + 1)] - a[y * w + Math.Max(0, x - r)]; } }
        for (int x = 0; x < w; x++) { double s = 0; for (int y = -r; y <= r; y++) s += t[Math.Min(h - 1, Math.Max(0, y)) * w + x];
            for (int y = 0; y < h; y++) { o[y * w + x] = s / (2 * r + 1); s += t[Math.Min(h - 1, y + r + 1) * w + x] - t[Math.Max(0, y - r) * w + x]; } }
        return o;
    }

    // 정사각형 투명 캔버스 가운데(아래쪽 맞춤)에 넣고 크기 맞춤 (+회전/좌우반전)
    public static Bitmap FitSquare(Bitmap src, int size, double rotateDeg, bool mirror, double fill)
    {
        var o = new Bitmap(size, size, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(o)) {
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            double s = Math.Min(size * fill / src.Width, size * fill / src.Height);
            float dw = (float)(src.Width * s), dh = (float)(src.Height * s);
            g.TranslateTransform(size / 2f, size / 2f);
            if (rotateDeg != 0) g.RotateTransform((float)rotateDeg);
            if (mirror) g.ScaleTransform(-1, 1);
            g.DrawImage(src, -dw / 2, -dh / 2, dw, dh);
        }
        return o;
    }

    // 도시 이미지: 파괴된 밤 도시 느낌으로 (어둡게, 차갑게, 군데군데 불씨/그을음)
    public static Bitmap RuinCity(string path, int seed)
    {
        var src = new Bitmap(path); int w = src.Width, h = src.Height; var p = Read(src); src.Dispose();
        var rnd = new Random(seed);
        // 그을음/불씨 위치
        int n = Math.Max(3, w * h / 9000);
        var cx = new int[n]; var cy = new int[n]; var cr = new double[n]; var hot = new bool[n];
        for (int k = 0; k < n; k++) { cx[k] = rnd.Next(w); cy[k] = rnd.Next(h); cr[k] = 2 + rnd.NextDouble() * Math.Max(4, w / 45.0); hot[k] = rnd.NextDouble() < 0.22; }
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
            int i = y * w + x; int c = p[i]; int a = A(c); if (a == 0) continue;
            double r = R(c), g = G(c), b = B(c);
            double l = 0.3 * r + 0.59 * g + 0.11 * b;
            // 채도 줄이고 어둡게, 푸른 밤빛
            double cont = (l / 255.0); cont = Math.Pow(cont, 1.35);
            double L = cont * 200;
            double nr = L * 0.62 + r * 0.12, ng = L * 0.74 + g * 0.12, nb = L * 0.98 + b * 0.14;
            // 밝은 창문은 살짝 시안 빛
            if (l > 205) { nr += 10; ng += 30; nb += 45; }
            for (int k = 0; k < n; k++) {
                double dx = x - cx[k], dy = y - cy[k]; double d2 = dx * dx + dy * dy; double rr = cr[k] * cr[k];
                if (d2 > rr) continue;
                double t = 1 - d2 / rr;
                if (hot[k]) { t = t * t; nr = nr * (1 - t * 0.4) + 255 * t * 0.55; ng = ng * (1 - t * 0.5) + 130 * t * 0.45; nb = nb * (1 - t * 0.7); }
                else { nr *= 1 - t * 0.6; ng *= 1 - t * 0.6; nb *= 1 - t * 0.55; }
            }
            p[i] = Pack(a, (int)nr, (int)ng, (int)nb);
        }
        return Write(p, w, h);
    }

    // 전체 색감 보정(콜로니 끝, 지면 등): 차가운 금속빛
    public static Bitmap CoolGrade(string path, double bright)
    {
        var src = new Bitmap(path); int w = src.Width, h = src.Height; var p = Read(src); src.Dispose();
        for (int i = 0; i < p.Length; i++) {
            int c = p[i]; int a = A(c); if (a == 0) continue;
            double l = 0.3 * R(c) + 0.59 * G(c) + 0.11 * B(c);
            double t = Math.Pow(l / 255.0, 1.15) * bright;
            p[i] = Pack(a, (int)(t * 150 + R(c) * 0.15), (int)(t * 205 + G(c) * 0.12), (int)(t * 255 + B(c) * 0.1));
        }
        return Write(p, w, h);
    }

    // 바뀐 영역을 가장자리가 부드럽게 원본과 섞이도록 (타원형으로 서서히)
    public static Bitmap Feather(Bitmap orig, Bitmap changed)
    {
        int w = orig.Width, h = orig.Height; var a = Read(orig); var b = Read(changed); var o = new int[a.Length];
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
            double nx = (x - w / 2.0) / (w / 2.0), ny = (y - h / 2.0) / (h / 2.0);
            double d = Math.Sqrt(nx * nx + ny * ny);
            double t = d < 0.62 ? 1 : (d > 0.98 ? 0 : 1 - (d - 0.62) / 0.36);
            t = t * t * (3 - 2 * t);
            int i = y * w + x;
            o[i] = Pack(255, (int)(R(a[i]) * (1 - t) + R(b[i]) * t), (int)(G(a[i]) * (1 - t) + G(b[i]) * t), (int)(B(a[i]) * (1 - t) + B(b[i]) * t));
        }
        return Write(o, w, h);
    }

    public static void SavePng(Bitmap b, string path) { b.Save(path, ImageFormat.Png); }
}
