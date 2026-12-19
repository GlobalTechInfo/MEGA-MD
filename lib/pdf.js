export function buildPdf(jpeg, width, height) {
    const pageW = Math.max(1, Math.round(width));
    const pageH = Math.max(1, Math.round(height));
    const content = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ`;
    const objects = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
        `<< /Type /XObject /Subtype /Image /Width ${pageW} /Height ${pageH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
        `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`
    ];
    const parts = [];
    let offset = 0;
    const push = (chunk) => {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'latin1');
        parts.push(buf);
        offset += buf.length;
    };
    push('%PDF-1.4\n');
    const offsets = [];
    objects.forEach((body, i) => {
        offsets.push(offset);
        push(`${i + 1} 0 obj\n${body}`);
        if (i === 3) {
            push(jpeg);
            push('\nendstream\nendobj\n');
        }
        else if (i === 4) {
            push('\nendobj\n');
        }
        else {
            push('\nendobj\n');
        }
    });
    const xrefStart = offset;
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const o of offsets) xref += `${String(o).padStart(10, '0')} 00000 n \n`;
    push(xref);
    push(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);
    return Buffer.concat(parts);
}
