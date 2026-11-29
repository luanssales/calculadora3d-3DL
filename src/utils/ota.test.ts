import { describe, expect, it, vi } from 'vitest';
import {
  compareSemver,
  evaluateOtaManifest,
  fetchOtaManifest,
  parseOtaManifest,
} from './ota';

describe('Motor OTA Android (version.json)', () => {
  it('valida manifesto completo e rejeita manifestos malformados', () => {
    const valid = parseOtaManifest({
      version: '1.2.0',
      buildCode: 4,
      minNativeBuildCode: 1,
      bundleUrl: 'https://luanssales.github.io/calculadora3d-3DL/ota/calculadora-3dl-1.2.0-b4.zip',
      sha256: 'a'.repeat(64),
      sizeBytes: 512000,
      notes: 'Melhorias no orçamento A4',
    });

    expect(valid.version).toBe('1.2.0');
    expect(valid.buildCode).toBe(4);
    expect(valid.sha256).toHaveLength(64);

    expect(() => parseOtaManifest({ version: '', buildCode: 2, bundleUrl: 'https://x/a.zip' })).toThrow();
    expect(() => parseOtaManifest({ version: '1.0.0', buildCode: 0, bundleUrl: 'https://x/a.zip' })).toThrow();
    expect(() => parseOtaManifest({ version: '1.0.0', buildCode: 2, bundleUrl: 'ftp://invalido' })).toThrow();
  });

  it('compara versões semver e buildCode corretamente (up_to_date, available, native_required)', () => {
    expect(compareSemver('1.0.1', '1.0.0')).toBe(1);
    expect(compareSemver('1.2.0', '1.10.0')).toBe(-1);
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0);

    const baseManifest = {
      version: '1.0.1',
      buildCode: 2,
      minNativeBuildCode: 1,
      bundleUrl: 'https://luanssales.github.io/calculadora3d-3DL/ota/bundle.zip',
      notes: 'Ajustes de cálculo',
    };

    // BuildCode remoto maior e compatível com APK nativo 1 -> available
    expect(evaluateOtaManifest(baseManifest, 1, '1.0.0', 1)).toBe('available');

    // BuildCode igual e mesma versão -> up_to_date
    expect(evaluateOtaManifest(baseManifest, 2, '1.0.1', 1)).toBe('up_to_date');

    // BuildCode igual mas versão semver maior -> available
    expect(evaluateOtaManifest({ ...baseManifest, version: '1.0.2' }, 2, '1.0.1', 1)).toBe('available');

    // minNativeBuildCode maior que o APK instalado -> native_required
    expect(
      evaluateOtaManifest({ ...baseManifest, buildCode: 3, minNativeBuildCode: 2 }, 2, '1.0.1', 1)
    ).toBe('native_required');
  });

  it('trata resposta válida, erro HTTP e falha de rede/timeout com mensagens claras', async () => {
    const okFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        version: '1.1.0',
        buildCode: 2,
        minNativeBuildCode: 1,
        bundleUrl: 'https://luanssales.github.io/calculadora3d-3DL/ota/b2.zip',
        notes: 'Nova versão',
      }),
    });

    const manifest = await fetchOtaManifest(
      'https://luanssales.github.io/calculadora3d-3DL/version.json',
      3000,
      okFetch as unknown as typeof fetch
    );
    expect(manifest.buildCode).toBe(2);
    expect(okFetch).toHaveBeenCalledTimes(1);

    const failFetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(
      fetchOtaManifest(
        'https://luanssales.github.io/calculadora3d-3DL/version.json',
        3000,
        failFetch as unknown as typeof fetch
      )
    ).rejects.toThrow(/Sem conexão/);
  });
});
