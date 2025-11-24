import { StyleSheet, Text, View, Image} from 'react-native'
import {Link} from 'expo-router'

const Logo = require ( '../assets/ScholarConnect.jpeg')
const Home = () => {
    return (
        <View style={styles.container}>
            <Image source={Logo} style={styles.img} />

            <Text style={styles.title}>ScholarConnect</Text>

            <Text style={{ marginTop: 10, marginBottom: 30}}>AUP Working Student Management System</Text>

            <Link href="/(auth)/login" style={styles.link}>Login Page</Link>
              <Link href="/register" style={styles.link}>Register Page</Link>
              <Link href="/student" style={styles.link}>Student Page</Link>

        </View>
    )
}
export default Home
const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center'
    },
    title: {
        fontWeight: 'bold',
        fontSize: 18
    },
    img: {
        width: 150,
        height: 150,
        marginVertical: 20,
        resizeMode: 'contain'
    },
    card: {
    padding: 20,
    borderRadius: 10,
    backgroundColor: '#f0f0f0'

    },
    link: {
        marginVertical: 10,
        borderBottomWidth: 1
    }
})