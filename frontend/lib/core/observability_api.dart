import 'dart:convert';
import 'package:http/http.dart' as http;

class ObservabilityApi {
  final String baseUrl;
  final String token;
  final http.Client _client;
  ObservabilityApi({required this.baseUrl, required this.token, http.Client? client})
      : _client = client ?? http.Client() {
    final uri = Uri.tryParse(baseUrl);
    final secure = uri != null && uri.scheme == 'https';
    final local = uri != null &&
        uri.scheme == 'http' &&
        (uri.host == 'localhost' || uri.host == '127.0.0.1');
    if (!secure && !local) throw ArgumentError('HTTPS is required outside localhost');
    if (token.length < 32) throw ArgumentError('Invalid operator token');
  }

  Future<Map<String, dynamic>> getJson(String path) async {
    final uri = Uri.parse(baseUrl).resolve(path);
    final response = await _client
        .get(uri, headers: {'Authorization': 'Bearer $token', 'Accept': 'application/json'})
        .timeout(const Duration(seconds: 6));
    if (response.statusCode == 401) throw const FormatException('Not authorised');
    if (response.statusCode != 200) throw FormatException('Service returned HTTP ${response.statusCode}');
    final data = jsonDecode(response.body);
    if (data is! Map<String, dynamic>) throw const FormatException('Unexpected API response');
    return data;
  }

  Future<Map<String, dynamic>> metrics() => getJson('/api/v1/metrics');
  Future<Map<String, dynamic>> incidents() => getJson('/api/v1/incidents?limit=50');
  Future<Map<String, dynamic>> alerts() => getJson('/api/v1/alerts');
  Future<Map<String, dynamic>> events() => getJson('/api/v1/events?limit=50');
  void close() => _client.close();
}
