import type { AppManifest } from "./manifest";

export interface GeneratedFile {
  path: string;
  content: string;
}

export function snakeCase(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
}

export function pascalCase(value: string): string {
  return value
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join("");
}

function hexToFlutterColor(hex: string): string {
  const digits = hex.replace("#", "").padStart(8, "F").toUpperCase();
  return `Color(0x${digits})`;
}

function dartString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\$/g, "\\$");
}

function yamlQuote(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function packageSlug(manifest: AppManifest): string {
  return manifest.slug.replace(/-/g, "_");
}

export function generateProject(manifest: AppManifest, rawYaml: string): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const pkg = packageSlug(manifest);
  const screens = manifest.screens.length > 0 ? manifest.screens : [{ name: "Home", type: "home" as const, description: undefined, gated: false }];
  const home = screens.find((screen) => screen.type === "home") ?? screens[0];

  const add = (path: string, content: string) => files.push({ path, content });

  add("pubspec.yaml", genPubspec(manifest, pkg));
  add("analysis_options.yaml", genAnalysisOptions());
  add(".gitignore", genGitignore());
  add("assets/config/app.yaml", rawYaml.trimEnd() + "\n");
  add("lib/core/config.dart", genConfig());
  add("lib/core/theme.dart", genTheme());
  add("lib/core/services.dart", genServices());
  add("lib/core/entitlements.dart", genEntitlements());
  add("lib/ads/ad_service.dart", genAdService());
  add("lib/widgets/pro_gate.dart", genProGate());
  add("lib/paywall/paywall_screen.dart", genPaywall());
  add("lib/main.dart", genMain(manifest, screens, home));
  for (const screen of screens) {
    add(`lib/features/${snakeCase(screen.name)}/${snakeCase(screen.name)}_screen.dart`, genScreen(manifest, screen, screens, home));
  }
  add("test/config_test.dart", genConfigTest(pkg));
  add(".github/workflows/android-apk.yml", genAndroidApkWorkflow(pkg));
  add("README.md", genReadme(manifest, pkg));
  add("docs/store-checklist.md", genStoreChecklist(manifest));

  return files;
}

function genPubspec(manifest: AppManifest, pkg: string): string {
  const description = dartString(manifest.tagline ?? manifest.differentiation).slice(0, 160);
  return `name: ${pkg}
description: ${description}
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.4.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  cupertino_icons: ^1.0.8
  google_mobile_ads: ^9.2.0
  purchases_flutter: ^12.1.0
  yaml: ^3.1.2

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^5.0.0

flutter:
  uses-material-design: true
  assets:
    - assets/config/app.yaml
`;
}

function genAnalysisOptions(): string {
  return `include: package:flutter_lints/flutter.yaml

linter:
  rules:
    prefer_const_constructors: true
    prefer_final_locals: true
`;
}

function genGitignore(): string {
  return `.dart_tool/
.packages
build/
.idea/
*.iml
android/.gradle/
ios/Pods/
ios/.symlinks/
ios/Flutter/Flutter.framework
ios/Flutter/Flutter.podspec
.DS_Store
`;
}

function genConfig(): string {
  return `import 'dart:ui';

import 'package:flutter/services.dart';
import 'package:yaml/yaml.dart';

class ScreenConfig {
  final String name;
  final String type;
  final String description;
  final bool gated;

  const ScreenConfig({
    required this.name,
    required this.type,
    required this.description,
    required this.gated,
  });
}

class ProductConfig {
  final String id;
  final String price;
  final int trialDays;

  const ProductConfig({required this.id, required this.price, required this.trialDays});
}

class AdUnitConfig {
  final String id;
  final String type;
  final String platform;
  final String screen;

  const AdUnitConfig({
    required this.id,
    required this.type,
    required this.platform,
    required this.screen,
  });
}

class AppConfig {
  final String name;
  final String slug;
  final String tagline;
  final String differentiation;
  final String ahaMoment;
  final Color seedColor;
  final List<ScreenConfig> screens;
  final String entitlement;
  final String revenuecatPublicKey;
  final List<ProductConfig> products;
  final String androidAdAppId;
  final String iosAdAppId;
  final List<AdUnitConfig> adUnits;
  final String privacyUrl;
  final String termsUrl;
  final String supportUrl;

  const AppConfig({
    required this.name,
    required this.slug,
    required this.tagline,
    required this.differentiation,
    required this.ahaMoment,
    required this.seedColor,
    required this.screens,
    required this.entitlement,
    required this.revenuecatPublicKey,
    required this.products,
    required this.androidAdAppId,
    required this.iosAdAppId,
    required this.adUnits,
    required this.privacyUrl,
    required this.termsUrl,
    required this.supportUrl,
  });

  static Future<AppConfig> load() async {
    final raw = await rootBundle.loadString('assets/config/app.yaml');
    final doc = loadYaml(raw) as YamlMap;
    return fromYaml(doc);
  }

  static AppConfig fromYaml(YamlMap doc) {
    final theme = doc['theme'] as YamlMap? ?? YamlMap();
    final bundle = doc['bundleId'] as YamlMap? ?? YamlMap();
    final subscription = doc['subscription'] as YamlMap? ?? YamlMap();
    final ads = doc['ads'] as YamlMap? ?? YamlMap();

    final seed = (theme['seed'] as String? ?? '#6750A4').replaceAll('#', '');
    final seedValue = int.tryParse(seed.length == 6 ? 'FF' + seed.toUpperCase() : seed.toUpperCase(), radix: 16) ?? 0xFF6750A4;

    final screens = <ScreenConfig>[];
    final screenList = doc['screens'] as YamlList? ?? YamlList();
    for (final entry in screenList) {
      if (entry is! YamlMap) continue;
      screens.add(ScreenConfig(
        name: entry['name'] as String? ?? 'Screen',
        type: entry['type'] as String? ?? 'custom',
        description: entry['description'] as String? ?? '',
        gated: entry['gated'] == true,
      ));
    }

    final products = <ProductConfig>[];
    final productList = subscription['products'] as YamlList? ?? YamlList();
    for (final entry in productList) {
      if (entry is! YamlMap) continue;
      products.add(ProductConfig(
        id: entry['id'] as String? ?? '',
        price: entry['price'] as String? ?? '',
        trialDays: entry['trialDays'] is int ? entry['trialDays'] as int : 0,
      ));
    }

    final adUnits = <AdUnitConfig>[];
    final unitList = ads['units'] as YamlList? ?? YamlList();
    for (final entry in unitList) {
      if (entry is! YamlMap) continue;
      adUnits.add(AdUnitConfig(
        id: entry['id'] as String? ?? '',
        type: entry['type'] as String? ?? 'banner',
        platform: entry['platform'] as String? ?? 'both',
        screen: entry['screen'] as String? ?? '',
      ));
    }

    return AppConfig(
      name: doc['name'] as String? ?? 'App',
      slug: doc['slug'] as String? ?? 'app',
      tagline: doc['tagline'] as String? ?? '',
      differentiation: doc['differentiation'] as String? ?? '',
      ahaMoment: doc['ahaMoment'] as String? ?? '',
      seedColor: Color(seedValue),
      screens: screens,
      entitlement: subscription['entitlement'] as String? ?? 'pro',
      revenuecatPublicKey: subscription['revenuecatPublicKey'] as String? ?? '',
      products: products,
      androidAdAppId: ads['androidAppId'] as String? ?? '',
      iosAdAppId: ads['iosAppId'] as String? ?? '',
      adUnits: adUnits,
      privacyUrl: doc['privacyUrl'] as String? ?? '',
      termsUrl: doc['termsUrl'] as String? ?? '',
      supportUrl: doc['supportUrl'] as String? ?? '',
    );
  }
}
`;
}

function genTheme(): string {
  return `import 'package:flutter/material.dart';

import 'config.dart';

ThemeData buildTheme(AppConfig config) {
  final scheme = ColorScheme.fromSeed(seedColor: config.seedColor);
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    appBarTheme: const AppBarTheme(centerTitle: true),
  );
}
`;
}

function genServices(): string {
  return `import '../ads/ad_service.dart';
import 'config.dart';
import 'entitlements.dart';

class Services {
  static AppConfig? _config;
  static Entitlements? _entitlements;
  static AdService? _ads;

  static void init(AppConfig config) {
    _config = config;
    _entitlements = Entitlements(config);
    _ads = AdService(config);
  }

  static AppConfig get config => _config!;
  static Entitlements get entitlements => _entitlements!;
  static AdService get ads => _ads!;
}
`;
}

function genEntitlements(): string {
  return `import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:purchases_flutter/purchases_flutter.dart';

import 'config.dart';

class Entitlements extends ChangeNotifier {
  Entitlements(this._config);

  final AppConfig _config;
  bool _pro = false;

  bool get isPro => _pro;

  bool _hasEntitlement(CustomerInfo customer) {
    return customer.entitlements.all[_config.entitlement]?.isActive ?? false;
  }

  Future<void> refresh() async {
    try {
      final customer = await Purchases.getCustomerInfo();
      _pro = _hasEntitlement(customer);
    } on PlatformException {
      _pro = false;
    }
    notifyListeners();
  }

  Future<bool> purchase(ProductConfig product) async {
    try {
      final offerings = await Purchases.getOfferings();
      final packages = offerings.current?.availablePackages ?? const <Package>[];
      Package? match;
      for (final package in packages) {
        if (package.storeProduct.identifier == product.id) {
          match = package;
          break;
        }
      }
      if (match == null) {
        return false;
      }
      final result = await Purchases.purchasePackage(match);
      final customer = result.customerInfo;
      _pro = _hasEntitlement(customer);
      notifyListeners();
      return _pro;
    } on PlatformException catch (error) {
      if (error.code == '1') {
        return false;
      }
      return false;
    }
  }

  Future<bool> restore() async {
    try {
      final customer = await Purchases.restorePurchases();
      _pro = _hasEntitlement(customer);
      notifyListeners();
      return _pro;
    } on PlatformException {
      return false;
    }
  }
}
`;
}

function genAdService(): string {
  return `import 'dart:async';

import 'package:flutter/material.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

import '../core/config.dart';

class AdService {
  AdService(this._config);

  final AppConfig _config;

  bool get enabled => _config.androidAdAppId.isNotEmpty || _config.iosAdAppId.isNotEmpty;

  AdUnitConfig? unitById(String unitId) {
    for (final unit in _config.adUnits) {
      if (unit.id == unitId) {
        return unit;
      }
    }
    return null;
  }

  String? unitIdFor(String unitId) {
    final unit = unitById(unitId);
    if (unit == null || !enabled) {
      return null;
    }
    return _resolveStoreUnitId(unit);
  }

  String? bannerUnitForScreen(String screenName) {
    for (final unit in _config.adUnits) {
      if (unit.type == 'banner' && unit.screen == screenName) {
        return unitIdFor(unit.id);
      }
    }
    return null;
  }

  String? rewardedUnitForScreen(String screenName) {
    for (final unit in _config.adUnits) {
      if (unit.type == 'rewarded' && unit.screen == screenName) {
        return unitIdFor(unit.id);
      }
    }
    return null;
  }

  String _resolveStoreUnitId(AdUnitConfig unit) {
    return unit.id;
  }

  Future<bool> showRewarded(String unitId) async {
    final adUnitId = unitIdFor(unitId);
    if (adUnitId == null) {
      return false;
    }
    final completer = Completer<bool>();
    RewardedAd.load(
      adUnitId: adUnitId,
      request: const AdRequest(),
      rewardedAdLoadCallback: RewardedAdLoadCallback(
        onAdLoaded: (ad) {
          ad.fullScreenContentCallback = FullScreenContentCallback(
            onAdDismissedFullScreenContent: (dismissed) {
              dismissed.dispose();
              if (!completer.isCompleted) {
                completer.complete(false);
              }
            },
            onAdFailedToShowFullScreenContent: (failed, error) {
              failed.dispose();
              if (!completer.isCompleted) {
                completer.complete(false);
              }
            },
          );
          ad.show(onUserEarnedReward: (ad, reward) {
            if (!completer.isCompleted) {
              completer.complete(true);
            }
          });
        },
        onAdFailedToLoad: (error) {
          if (!completer.isCompleted) {
            completer.complete(false);
          }
        },
      ),
    );
    return completer.future;
  }
}

class FactoryBanner extends StatefulWidget {
  const FactoryBanner({super.key, required this.adService, required this.unitId});

  final AdService adService;
  final String unitId;

  @override
  State<FactoryBanner> createState() => _FactoryBannerState();
}

class _FactoryBannerState extends State<FactoryBanner> {
  BannerAd? _banner;

  @override
  void initState() {
    super.initState();
    final adUnitId = widget.adService.unitIdFor(widget.unitId);
    if (adUnitId == null) {
      return;
    }
    _banner = BannerAd(
      adUnitId: adUnitId,
      size: AdSize.banner,
      request: const AdRequest(),
      listener: BannerAdListener(
        onAdFailedToLoad: (ad, error) {
          ad.dispose();
          if (mounted) {
            setState(() {
              _banner = null;
            });
          }
        },
      ),
    )..load();
  }

  @override
  void dispose() {
    _banner?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final banner = _banner;
    if (banner == null) {
      return const SizedBox.shrink();
    }
    return SafeArea(
      child: SizedBox(
        width: banner.size.width.toDouble(),
        height: banner.size.height.toDouble(),
        child: AdWidget(ad: banner),
      ),
    );
  }
}
`;
}

function genProGate(): string {
  return `import 'package:flutter/material.dart';

import '../core/services.dart';
import '../paywall/paywall_screen.dart';

class ProGate extends StatelessWidget {
  const ProGate({super.key, required this.child, required this.featureName});

  final Widget child;
  final String featureName;

  @override
  Widget build(BuildContext context) {
    final entitlements = Services.entitlements;
    return ListenableBuilder(
      listenable: entitlements,
      builder: (context, _) {
        if (entitlements.isPro) {
          return child;
        }
        return Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.lock_outline, size: 48, color: Theme.of(context).colorScheme.primary),
                const SizedBox(height: 16),
                Text(
                  featureName,
                  style: Theme.of(context).textTheme.titleLarge,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                Text(
                  'Unlock this feature with Pro.',
                  style: Theme.of(context).textTheme.bodyMedium,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 24),
                FilledButton.icon(
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(builder: (_) => const PaywallScreen()),
                    );
                  },
                  icon: const Icon(Icons.workspace_premium),
                  label: const Text('See plans'),
                ),
                TextButton(
                  onPressed: () {
                    entitlements.refresh();
                  },
                  child: const Text('I already subscribed - refresh'),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
`;
}

function genPaywall(): string {
  return `import 'package:flutter/material.dart';

import '../core/config.dart';
import '../core/services.dart';

class PaywallScreen extends StatefulWidget {
  const PaywallScreen({super.key});

  @override
  State<PaywallScreen> createState() => _PaywallScreenState();
}

class _PaywallScreenState extends State<PaywallScreen> {
  bool _busy = false;
  String? _message;

  Future<void> _buy(ProductConfig product) async {
    setState(() {
      _busy = true;
      _message = null;
    });
    final ok = await Services.entitlements.purchase(product);
    if (!mounted) {
      return;
    }
    setState(() {
      _busy = false;
      _message = ok ? 'Pro is active. Thank you!' : 'Purchase did not complete.';
    });
    if (ok) {
      Navigator.of(context).pop();
    }
  }

  Future<void> _restore() async {
    setState(() {
      _busy = true;
      _message = null;
    });
    final ok = await Services.entitlements.restore();
    if (!mounted) {
      return;
    }
    setState(() {
      _busy = false;
      _message = ok ? 'Purchases restored.' : 'No previous purchase found.';
    });
  }

  @override
  Widget build(BuildContext context) {
    final config = Services.config;
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(title: const Text('Go Pro')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text('Unlock everything', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 8),
          Text(config.differentiation, style: Theme.of(context).textTheme.bodyMedium),
          const SizedBox(height: 24),
          for (final product in config.products)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Card(
                child: ListTile(
                  title: Text(product.price, style: const TextStyle(fontWeight: FontWeight.bold)),
                  subtitle: product.trialDays > 0
                      ? Text('Starts with a ' + product.trialDays.toString() + '-day free trial. Auto-renews until cancelled.')
                      : const Text('Auto-renews until cancelled.'),
                  trailing: _busy
                      ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                      : FilledButton(
                          onPressed: () => _buy(product),
                          child: const Text('Subscribe'),
                        ),
                ),
              ),
            ),
          TextButton(
            onPressed: _busy ? null : _restore,
            child: const Text('Restore purchases'),
          ),
          const SizedBox(height: 12),
          if (config.termsUrl.isNotEmpty)
            Text('Terms of use: ' + config.termsUrl, style: Theme.of(context).textTheme.bodySmall),
          if (config.privacyUrl.isNotEmpty)
            Text('Privacy policy: ' + config.privacyUrl, style: Theme.of(context).textTheme.bodySmall),
          const SizedBox(height: 8),
          Text(
            'Payment is charged to your store account. Subscriptions renew automatically unless cancelled at least 24 hours before the period ends.',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(color: scheme.onSurfaceVariant),
          ),
          if (_message != null) ...[
            const SizedBox(height: 16),
            Text(_message!, style: TextStyle(color: scheme.primary)),
          ],
        ],
      ),
    );
  }
}
`;
}

function genMain(manifest: AppManifest, screens: { name: string; type: string }[], home: { name: string }): string {
  const imports = screens
    .map((screen) => `import 'features/${snakeCase(screen.name)}/${snakeCase(screen.name)}_screen.dart';`)
    .join("\n");
  const routes = screens
    .filter((screen) => screen.name !== home.name)
    .map((screen) => {
      const cls = pascalCase(screen.name) + "Screen";
      return `        '/${snakeCase(screen.name)}': (context) => const ${cls}(),`;
    })
    .join("\n");
  return `import 'package:flutter/material.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';
import 'package:purchases_flutter/purchases_flutter.dart';

import 'core/config.dart';
import 'core/entitlements.dart';
import 'core/services.dart';
import 'core/theme.dart';
${imports}

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final config = await AppConfig.load();
  Services.init(config);

  if (config.androidAdAppId.isNotEmpty || config.iosAdAppId.isNotEmpty) {
    MobileAds.instance.initialize();
  }

  if (config.revenuecatPublicKey.isNotEmpty) {
    final configuration = PurchasesConfiguration(config.revenuecatPublicKey);
    await Purchases.configure(configuration);
    await Services.entitlements.refresh();
  }

  runApp(AppFactoryApp(config: config));
}

class AppFactoryApp extends StatelessWidget {
  const AppFactoryApp({super.key, required this.config});

  final AppConfig config;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: config.name,
      theme: buildTheme(config),
      home: const ${pascalCase(home.name)}Screen(),
      routes: <String, WidgetBuilder>{
${routes}
      },
    );
  }
}
`;
}

function genScreen(
  manifest: AppManifest,
  screen: { name: string; type: string; description?: string; gated?: boolean },
  screens: { name: string; type: string; description?: string; gated?: boolean }[],
  home: { name: string },
): string {
  const cls = pascalCase(screen.name) + "Screen";
  const isHome = screen.name === home.name;
  const title = dartString(screen.name);
  const description = dartString(screen.description ?? "");

  let body: string;
  if (isHome) {
    const navTiles = screens
      .filter((entry) => entry.name !== home.name)
      .map((entry) => {
        const route = snakeCase(entry.name);
        return `            ListTile(
              leading: const Icon(Icons.arrow_forward),
              title: const Text('${dartString(entry.name)}'),
              subtitle: const Text('${dartString(entry.description ?? "")}'),
              onTap: () => Navigator.of(context).pushNamed('/${route}'),
            ),`;
      })
      .join("\n");
    body = `ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Text(
              Services.config.tagline.isEmpty ? Services.config.name : Services.config.tagline,
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 12),
            if (Services.config.ahaMoment.isNotEmpty)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Try this first', style: Theme.of(context).textTheme.titleMedium),
                      const SizedBox(height: 8),
                      Text(Services.config.ahaMoment),
                    ],
                  ),
                ),
              ),
            const SizedBox(height: 12),
            Text(Services.config.differentiation, style: Theme.of(context).textTheme.bodyMedium),
            const SizedBox(height: 12),
            ...[
${navTiles}
            ],
          ],
        )`;
  } else if (screen.type === "list") {
    body = `ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: 12,
          itemBuilder: (context, index) {
            return Card(
              child: ListTile(
                leading: const Icon(Icons.label_outline),
                title: Text('Item ' + (index + 1).toString()),
                subtitle: const Text('${description}'),
              ),
            );
          },
        )`;
  } else {
    body = `Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.touch_app_outlined, size: 56, color: Theme.of(context).colorScheme.primary),
                const SizedBox(height: 16),
                Text(
                  '${title}',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 8),
                const Text('${description}'),
              ],
            ),
          ),
        )`;
  }

  const wrappedBody = screen.gated
    ? `ProGate(\n            featureName: '${title}',\n            child: ${body},\n          )`
    : body;

  return `import 'package:flutter/material.dart';

import '../../ads/ad_service.dart';
${screen.gated ? "import '../../widgets/pro_gate.dart';\n" : ""}import '../../core/services.dart';

class ${cls} extends StatelessWidget {
  const ${cls}({super.key});

  @override
  Widget build(BuildContext context) {
    final bannerUnitId = Services.ads.bannerUnitForScreen('${title}');
    return Scaffold(
      appBar: AppBar(title: const Text('${title}')),
      body: ${wrappedBody},
      bottomNavigationBar: bannerUnitId == null
          ? null
          : FactoryBanner(adService: Services.ads, unitId: bannerUnitId),
    );
  }
}
`;
}

function genConfigTest(pkg: string): string {
  return `import 'package:flutter_test/flutter_test.dart';

import 'package:${pkg}/core/config.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('loads app config from bundled manifest', () async {
    final config = await AppConfig.load();
    expect(config.name, isNotEmpty);
    expect(config.slug, isNotEmpty);
    expect(config.screens, isNotEmpty);
    expect(config.products, isNotEmpty);
    expect(config.entitlement, isNotEmpty);
  });
}
`;
}

function genReadme(manifest: AppManifest, pkg: string): string {
  const rcKey = manifest.subscription.revenuecatPublicKey ?? "(fill in app.yaml subscription.revenuecatPublicKey)";
  return `# ${manifest.name}

Generated by App Factory Studio from a build brief. Flutter app with a RevenueCat subscription gate and AdMob ads.

## What is inside

- ${manifest.differentiation}
- Screens: ${manifest.screens.map((screen) => screen.name + (screen.gated ? " (Pro)" : "")).join(", ")}
- Subscription entitlement: \`${manifest.subscription.entitlement}\`
- Products: ${manifest.subscription.products.map((product) => `\`${product.id}\` (${product.price})`).join(", ")}

## Build it

1. Install the Flutter SDK (stable channel).
2. Materialize the platform folders (this keeps every generated file):
   \`\`\`sh
   flutter create . --org ${manifest.bundleId.android.split(".").slice(0, -1).join(".")} --project-name ${pkg}
   \`\`\`
3. Copy the RevenueCat public SDK key into \`assets/config/app.yaml\` (\`subscription.revenuecatPublicKey\`). Current value: \`${rcKey}\`
4. Create the entitlement \`${manifest.subscription.entitlement}\` in RevenueCat and attach the products above, then mirror the products in App Store Connect and Google Play.
5. Replace the AdMob placeholder IDs in \`assets/config/app.yaml\` with real unit IDs, and publish \`app-ads.txt\` at your developer site root.
6. Run:
   \`\`\`sh
   flutter pub get
   flutter analyze
   flutter test
   flutter run
   \`\`\`

## Before a store submission

Read \`docs/store-checklist.md\`. It is the factory policy gate: what must be true before you ship.
`;
}

function genStoreChecklist(manifest: AppManifest): string {
  return `# Store Checklist — ${manifest.name}

## Google Play

- New personal developer accounts cannot publish to production until a closed test runs with at least 12 opted-in testers for 14 continuous days. Start the closed test first.
- Data safety form, content rating, and target audience answers must match real app behavior.
- Keep the ad-free upgrade reachable and honest: the free tier must show the app's real function.
- Interstitials must not appear on launch or between rapid actions. Rewarded ads are user-initiated only.

## App Store

- Guideline 3.1.1: digital features unlock through Apple in-app purchase only.
- The paywall shows price, period, trial length, restore, and working terms and privacy links.
- Guideline 4.3 risk: the listing must sell this app's own differentiation, never the category.
  This app's declared angle: ${manifest.differentiation}
- Privacy manifest and ATT declaration must match the ads configuration.

## Account health

- One developer account is a single point of failure. Ship real differences between apps: function, design, listing copy.
- Record every store submission outcome against this checklist.
`;
}

function genAndroidApkWorkflow(pkg: string): string {
  return `# Builds a release APK on every push to main and uploads it as a workflow artifact.
# Download it from the Actions tab -> latest run -> Artifacts -> app-release-apk.
# Install on an Android device: enable "Install unknown apps" for your file
# manager, then open the APK. No Google Play account needed for local testing.
name: Android APK

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: "17"

      - uses: subosito/flutter-action@v2
        with:
          channel: stable

      - name: Materialize Flutter platforms
        run: flutter create . --org com.yourco --project-name ${pkg}

      - name: Disable Android lint in release build (lint crashes on current AGP)
        run: |
          python3 - <<'PYEOF'
          import pathlib
          kts = pathlib.Path('android/app/build.gradle.kts')
          groovy = pathlib.Path('android/app/build.gradle')
          target = kts if kts.exists() else groovy
          text = target.read_text()
          if 'lint {' not in text:
              if target == kts:
                  block = 'lint {\n        checkReleaseBuilds = false\n        abortOnError = false\n    }\n\n    '
              else:
                  block = 'lint {\n        checkReleaseBuilds false\n        abortOnError false\n    }\n\n    '
              text = text.replace('android {', 'android {\n    ' + block, 1)
              target.write_text(text)
              print('lint disabled in', target)
          PYEOF

      - name: Remove template widget test
        run: rm -f test/widget_test.dart

      - name: Resolve dependencies
        run: flutter pub get

      - name: Analyze
        run: flutter analyze --no-fatal-warnings --no-fatal-infos

      - name: Build release APK
        run: flutter build apk --release

      - name: Upload APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: app-release-apk
          path: build/app/outputs/flutter-apk/app-release.apk
          if-no-files-found: error
`;
}
