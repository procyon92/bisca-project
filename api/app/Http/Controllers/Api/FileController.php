<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Response;

class FileController extends Controller
{
    /**
     * G1: Upload de foto/avatar de forma independente.
     * Útil para pré-visualização no frontend antes de submeter o formulário de perfil.
     * Route: POST /api/files/photos_avatars
     */
    public function store(Request $request)
    {
        // NF6: Validação rigorosa do ficheiro (Máximo 4MB)
        $request->validate([
            'photo' => 'required|image|mimes:jpeg,png,jpg,gif|max:4096',
        ]);

        // Armazena no disco 'public' dentro da pasta 'photos_avatars'
        $path = $request->file('photo')->store('photos_avatars', 'public');

        return response()->json([
            'message' => 'Upload realizado com sucesso.',
            'filename' => basename($path),
            'url' => asset('storage/' . $path) // Gera o URL completo para o frontend
        ], 201);
    }

    /**
     * G1: Serve a imagem do avatar.
     * Permite à API controlar o acesso e garantir os headers de Content-Type corretos.
     * Route: GET /api/files/photos_avatars/{filename}
     */
    public function show($filename)
    {
        // NF7: Proteção contra Directory Traversal (segurança de caminhos)
        if (preg_match('/\.\.+/', $filename) || strpos($filename, '/') !== false || strpos($filename, '\\') !== false) {
            return response()->json(['message' => 'Nome de ficheiro inválido.'], 400);
        }

        $path = 'photos_avatars/' . $filename;

        // Verificação de existência no disco público
        if (!Storage::disk('public')->exists($path)) {
            return response()->json(['message' => 'Imagem não encontrada.'], 404);
        }

        // Recupera o caminho completo
        $path = Storage::disk('public')->path('photos_avatars/' . $filename);

        // Verificação adicional de existência do ficheiro
        if (!Storage::disk('public')->exists('photos_avatars/' . $filename)) {
            return response()->json(['message' => 'Imagem não encontrada.'], 404);
        }

        // Devolve o ficheiro com o Content-Type correto
        return Response::file($path);
    }
}
