import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { Link } from "expo-router";
import { useState } from "react";
import { useUser } from "../../hooks/useUser";
import { Keyboard } from "react-native";

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState("");
  const [error, setError ] = useState(null)

  const { login } = useUser()

  const handleSubmit = async () => {
    setError(null)

    Keyboard.dismiss();
    try {
      await login(email, password)
      console.log('current user is:', user)
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <View style={styles.container}>
    
      <Text style={styles.welcome}>Welcome Back</Text>
      <Text style={styles.title}>ScholarConnect</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>Login</Text>
      </TouchableOpacity>

      {error && <Text style={styles.error}>{error}</Text>}

      <Text style={styles.footerText}>
        Don’t have an account?{" "}
        <Link href="/(auth)/register" style={styles.link}>
          Register
        </Link>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 30,
  },
  header: {
    fontWeight: "600",
    alignItems: "center",   // centers both texts
    marginBottom: 30,       // spacing before inputs
  },
  welcome: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 2, 
  }, 
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 30, marginLeft: 0 },
  input: {
    width: "100%",
    maxWidth: 500,          
    height: 45,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 14,
    marginBottom: 16,
    alignSelf: "center",    
    backgroundColor: "#fff",
    fontSize: 16,
    boxSizing: "border-box", 
  },
  button: {
    backgroundColor: "#007bff",
    width: "100%",
    maxWidth: 500,           
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",    
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    transition: "background-color 0.2s ease", 
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  footerText: { marginTop: 20, fontSize: 14 },
  link: { color: "#007bff", fontWeight: "600" },

  error: {
    color: '#b71c1c',
    padding: 10,
    backgroundColor: '#ffebee',
    borderColor: '#e57373',
    borderWidth: 1,
    borderRadius: 6,
    marginHorizontal: 10,
    marginTop: 12,
  }
});
